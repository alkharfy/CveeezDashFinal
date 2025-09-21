
"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { useForm } from "react-hook-form";
import { z } from "zod";
import { useEffect, useMemo, useState, useCallback } from "react";
import { useRouter } from "next/navigation";

import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import {
  Form,
  FormControl,
  FormDescription,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Checkbox } from "@/components/ui/checkbox";
import { Skeleton } from "@/components/ui/skeleton";
import { Loader2 } from "lucide-react";

import { useAuth } from "@/hooks/use-auth";
import { useToast } from "@/hooks/use-toast";

import { collection, addDoc, serverTimestamp, getDocs, query, where, DocumentData } from "firebase/firestore";
import { db } from "@/lib/firebase";
import type { User } from "@/lib/types";

/* ---------------------- Helpers & constants ---------------------- */
const normalizePhone = (raw?: string | null) => {
  if (!raw) return undefined;
  const digits = raw.replace(/[^\d+]/g, "");
  if (!digits) return undefined;
  if (digits.startsWith("+")) return digits;
  if (digits.length === 11 && digits.startsWith("0")) return "+20" + digits.slice(1);
  return "+" + digits;
};

const priorityOrder: Record<"low" | "medium" | "high", number> = { low: 1, medium: 2, high: 3 };

/* ----------------------------- Schema ---------------------------- */
const formSchema = z
  .object({
    taskTitle: z.string().trim().min(3, "Task title must be at least 3 characters."),
    description: z.string().trim().min(5, "Description must be at least 5 characters."),
    priority: z.enum(["low", "medium", "high"]).default("medium"),

    // assignees (optional)
    assignModerator: z.string().optional().nullable(),
    assignDesigner: z.string().optional().nullable(),

    // client info
    clientName: z.string().optional().transform((s) => (s && s.trim().length ? s.trim() : undefined)),
    clientPhone: z.string().optional().transform((s) => (s && s.trim().length ? s.trim() : undefined)),
    clientJobTitle: z.string().optional(),
    clientEmail: z.string().email().optional().or(z.literal('')),

    // services (required at least one)
    services: z.array(z.string()).min(1, "Select at least one service."),

    // work experience block
    experienceYears: z.enum(["0-1", "1-3", "3-5", "5+"]).optional().nullable(),
    experienceSummary: z.string().optional().transform((s) => (s && s.trim().length ? s.trim() : undefined)),
    portfolioUrl: z
      .string()
      .optional()
      .transform((s) => (s && s.trim().length ? s.trim() : undefined))
      .refine((v) => !v || /^https?:\/\//i.test(v), { message: "Must be a valid URL." }),
  })
  .superRefine((_vals, _ctx) => {
    // cross-field checks if needed
  });

/* --------------------------- Component --------------------------- */
export default function CreateTaskPage() {
  const { user, isLoading: isAuthLoading } = useAuth();
  const router = useRouter();
  const { toast } = useToast();

  const [users, setUsers] = useState<User[]>([]);
  const [isUsersLoading, setIsUsersLoading] = useState(true);

  const canCreateTask = user?.role === "admin" || user?.role === "moderator";

  useEffect(() => {
    if (!isAuthLoading && !canCreateTask) router.push("/dashboard");
  }, [user, isAuthLoading, canCreateTask, router]);

  // Fetch moderators & designers (with role filter if available)
  useEffect(() => {
    const fetchUsers = async () => {
      if (!user || !canCreateTask) return;
      try {
        setIsUsersLoading(true);
        const usersCol = collection(db, "users");
        let list: User[] = [];
        try {
          const q = query(usersCol, where("role", "in", ["moderator", "designer"]));
          const snap = await getDocs(q);
          list = snap.docs.map((d) => ({ ...(d.data() as DocumentData), uid: d.id })) as User[];
        } catch {
          const snap = await getDocs(usersCol);
          list = snap.docs
            .map((d) => ({ ...(d.data() as DocumentData), uid: d.id }))
            .filter((u) => (u as User).role === "moderator" || (u as User).role === "designer") as User[];
        }
        setUsers(list);
      } catch (err) {
        console.error("Failed to fetch users:", err);
        toast({ title: "Error", description: "Could not load users for assignment.", variant: "destructive" });
      } finally {
        setIsUsersLoading(false);
      }
    };
    fetchUsers();
  }, [user, canCreateTask, toast]);

  const form = useForm<z.infer<typeof formSchema>>({
    resolver: zodResolver(formSchema),
    mode: "onChange",
    defaultValues: {
      taskTitle: "",
      description: "",
      priority: "medium",
      assignModerator: null,
      assignDesigner: null,
      clientName: "",
      clientPhone: "",
      clientJobTitle: "",
      clientEmail: "",
      services: [],
      experienceYears: null,
      experienceSummary: "",
      portfolioUrl: "",
    },
  });

  const moderators = useMemo(() => users.filter((u) => u.role === "moderator"), [users]);
  const designers = useMemo(() => users.filter((u) => u.role === "designer"), [users]);

  const buildKeywords = useCallback((title: string, description: string) => {
    const base = `${title} ${description}`.toLowerCase();
    const tokens = base
      .replace(/[^a-zA-Z0-9\u0600-\u06FF\s]/g, " ")
      .split(/\s+/)
      .filter(Boolean);
    return Array.from(new Set(tokens)).slice(0, 30);
  }, []);

  const toggleService = useCallback(
    (service: string) => {
      const current = form.getValues("services") || [];
      if (current.includes(service)) {
        form.setValue(
          "services",
          current.filter((s) => s !== service),
          { shouldValidate: true }
        );
      } else {
        form.setValue("services", [...current, service], { shouldValidate: true });
      }
    },
    [form]
  );

  async function onSubmit(values: z.infer<typeof formSchema>) {
    if (!user) {
      toast({ title: "Error", description: "You must be logged in to create a task.", variant: "destructive" });
      return;
    }

    try {
      const phoneNorm = normalizePhone(values.clientPhone ?? undefined);
      const keywords = buildKeywords(values.taskTitle, values.description);

      // No editable date field. We rely on serverTimestamp() only.
      const payload: Record<string, unknown> = {
        taskTitle: values.taskTitle,
        title: values.taskTitle, // alias for future-proofing
        description: values.description,
        priority: values.priority,
        priorityOrder: priorityOrder[values.priority],
        assignees: {
          moderatorId: values.assignModerator ?? null,
          designerId: values.assignDesigner ?? null,
        },
        services: values.services, // array<string>
        experience: {
          years: values.experienceYears ?? null,
          summary: values.experienceSummary ?? null,
          portfolioUrl: values.portfolioUrl ?? null,
        },
        client: {
          name: values.clientName ?? null,
          phone: values.clientPhone ?? null,
          jobTitle: values.clientJobTitle ?? null,
          email: values.clientEmail ?? null,
        },
        search: { phone: phoneNorm ?? null, keywords },
        status: "new",
        createdAt: serverTimestamp(), // auto-captured, not editable
        updatedAt: serverTimestamp(),
        createdBy: user.uid,
        creator: { uid: user.uid, role: user.role ?? "moderator", name: (user as any).displayName ?? "" },
        audit: { lastUpdatedBy: user.uid, lastAction: "create" },
      };

      await addDoc(collection(db, "tasks"), payload);

      toast({ title: "Success", description: "Task created successfully." });
      form.reset();
      router.push("/dashboard/my-tasks");
    } catch (error: any) {
      console.error("Create task failed", error);
      const msg =
        (error?.code?.includes("permission") && "You don't have permission to create tasks.") ||
        (error?.message?.includes("index") && "A Firestore index is required. Open the console link shown in logs.") ||
        (error?.code?.includes("appCheck") && "App Check failed to issue a token. Verify domain & site key.") ||
        "Failed to create task, please try again.";
      toast({ title: "Error", description: msg, variant: "destructive" });
    }
  }

  if (isAuthLoading || !canCreateTask) {
    return (
      <div className="space-y-4">
        <h1 className="text-3xl font-bold tracking-tight font-headline">Create New Task</h1>
        <Card>
          <CardHeader><CardTitle>Task Details</CardTitle></CardHeader>
          <CardContent>
            <div className="space-y-8">
              <Skeleton className="h-10 w-full" />
              <Skeleton className="h-20 w-full" />
              <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
                <Skeleton className="h-10 w-full" />
                <Skeleton className="h-10 w-full" />
                <Skeleton className="h-10 w-full" />
              </div>
              <Skeleton className="h-10 w-32" />
            </div>
          </CardContent>
        </Card>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      <h1 className="text-3xl font-bold tracking-tight font-headline">Create New Task</h1>

      <Card>
        <CardHeader><CardTitle>Task Details</CardTitle></CardHeader>
        <CardContent>
          <Form {...(form as any)}>
            <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-8">
              {/* Title */}
              <FormField
                control={form.control}
                name="taskTitle"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Title</FormLabel>
                    <FormControl>
                      <Input placeholder="e.g., Design a new landing page" {...field} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />

              {/* Description */}
              <FormField
                control={form.control}
                name="description"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Description</FormLabel>
                    <FormControl>
                      <Textarea placeholder="Add a detailed description for the task..." {...field} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />

              {/* Priority */}
              <FormField
                control={form.control}
                name="priority"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Priority</FormLabel>
                    <Select onValueChange={field.onChange} defaultValue={field.value}>
                      <FormControl>
                        <SelectTrigger><SelectValue placeholder="Select a priority" /></SelectTrigger>
                      </FormControl>
                      <SelectContent>
                        <SelectItem value="low">Low</SelectItem>
                        <SelectItem value="medium">Medium</SelectItem>
                        <SelectItem value="high">High</SelectItem>
                      </SelectContent>
                    </Select>
                    <FormMessage />
                  </FormItem>
                )}
              />

              {/* Assign Designer */}
              <FormField
                control={form.control}
                name="assignDesigner"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Assign Designer</FormLabel>
                    <Select onValueChange={field.onChange} defaultValue={field.value ?? undefined}>
                      <FormControl>
                        <SelectTrigger><SelectValue placeholder="Select a designer" /></SelectTrigger>
                      </FormControl>
                      <SelectContent>
                        {designers.map((d) => (
                          <SelectItem key={d.uid} value={d.uid}>{d.displayName ?? d.email ?? d.uid}</SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                    <FormMessage />
                  </FormItem>
                )}
              />

              {/* Assign Moderator */}
              <FormField
                control={form.control}
                name="assignModerator"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Assign Moderator</FormLabel>
                    <Select onValueChange={field.onChange} defaultValue={field.value ?? undefined}>
                      <FormControl>
                        <SelectTrigger><SelectValue placeholder="Select a moderator" /></SelectTrigger>
                      </FormControl>
                      <SelectContent>
                        {moderators.map((m) => (
                          <SelectItem key={m.uid} value={m.uid}>{m.displayName ?? m.email ?? m.uid}</SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                    <FormMessage />
                  </FormItem>
                )}
              />

              {/* Client Name */}
              <FormField
                control={form.control}
                name="clientName"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Client Name</FormLabel>
                    <FormControl>
                      <Input placeholder="Client's name" {...field} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />

              {/* Client Phone */}
              <FormField
                control={form.control}
                name="clientPhone"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Client Phone</FormLabel>
                    <FormControl>
                      <Input placeholder="Client's phone" {...field} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
              
              {/* Client Email */}
              <FormField
                control={form.control}
                name="clientEmail"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Client Email</FormLabel>
                    <FormControl>
                      <Input placeholder="Client's email" {...field} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />

              {/* Submit Button */}
              <Button type="submit" disabled={!form.formState.isValid || form.formState.isSubmitting}>
                {form.formState.isSubmitting && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                {form.formState.isSubmitting ? "Creating Task..." : "Create Task"}
              </Button>
            </form>
          </Form>
        </CardContent>
      </Card>
    </div>
  );
}

    