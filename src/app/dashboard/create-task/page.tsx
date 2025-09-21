
"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { useForm } from "react-hook-form";
import { z } from "zod";
import { Button } from "@/components/ui/button";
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
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { useAuth } from "@/hooks/use-auth";
import { useRouter } from "next/navigation";
import { useToast } from "@/hooks/use-toast";
import { collection, addDoc, serverTimestamp, getDocs } from "firebase/firestore";
import { db } from "@/lib/firebase";
import { useEffect, useState } from "react";
import type { User } from "@/lib/types";
import { Skeleton } from "@/components/ui/skeleton";
import { Loader2 } from "lucide-react";

const formSchema = z.object({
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
  clientEmail: z.string().email("Invalid email address").optional(),

  // services (required at least one)
  services: z.array(z.string()).min(1, "Select at least one service."),
  experienceYears: z.number().optional(),
  experienceSummary: z.string().optional(),
  portfolioUrl: z.string().url().optional(),
});

const priorityOrder = {
  low: 1,
  medium: 2,
  high: 3,
};

export default function CreateTaskPage() {
  const { user, isLoading: isAuthLoading } = useAuth();
  const router = useRouter();
  const { toast } = useToast();
  const [users, setUsers] = useState<User[]>([]);
  const [isUsersLoading, setIsUsersLoading] = useState(true);

  const canCreateTask = user?.role === 'admin' || user?.role === 'moderator';

  useEffect(() => {
    if (!isAuthLoading && !canCreateTask) {
      router.push('/dashboard');
    }
  }, [user, isAuthLoading, canCreateTask, router]);
  
  useEffect(() => {
    const fetchUsers = async () => {
      if (user && canCreateTask) {
        try {
          setIsUsersLoading(true);
          const usersCollection = collection(db, "users");
          const usersSnapshot = await getDocs(usersCollection);
          const usersList = usersSnapshot.docs.map(doc => ({ ...doc.data(), uid: doc.id } as User));
          setUsers(usersList);
        } catch (error) {
          console.error("Failed to fetch users:", error);
          toast({ title: "Error", description: "Could not load users for assignment.", variant: "destructive" })
        } finally {
          setIsUsersLoading(false);
        }
      }
    };
    fetchUsers();
  }, [user, canCreateTask, toast]);

  const form = useForm<z.infer<typeof formSchema>>({
    resolver: zodResolver(formSchema),
    mode: 'onChange',
    defaultValues: {
      taskTitle: "",
      description: "",
      priority: "medium",
      services: [],
    },
  });

  const moderators = users.filter(u => u.role === 'moderator');
  const designers = users.filter(u => u.role === 'designer');
  
  async function onSubmit(values: z.infer<typeof formSchema>) {
    if (!user) {
        toast({ title: "Error", description: "You must be logged in to create a task.", variant: "destructive" });
        return;
    }
    try {
        const phoneNorm = values.clientPhone ? values.clientPhone.replace(/\D/g, '') : null;
        const keywords = Array.from(new Set([
          ...values.taskTitle.toLowerCase().split(' '),
          ...values.description.toLowerCase().split(' '),
          ...(values.clientName?.toLowerCase().split(' ') || []),
        ]));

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
            services: values.services,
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
            createdAt: serverTimestamp(),
            createdBy: user.uid,
        };

        await addDoc(collection(db, "tasks"), payload);
        toast({
            title: "Success",
            description: "Task created successfully",
        });
        form.reset();
        router.push('/dashboard/my-tasks');
    } catch (error: any) {
        toast({
            title: "Error",
            description: "Failed to create task, please try again",
            variant: "destructive",
        });
    }
  }

  if (isAuthLoading || !canCreateTask) {
    return (
        <div className="space-y-4">
            <h1 className="text-3xl font-bold tracking-tight font-headline">Create New Task</h1>
            <Card>
                <CardHeader>
                    <CardTitle>Task Details</CardTitle>
                </CardHeader>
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
        <CardHeader>
          <CardTitle>Task Details</CardTitle>
        </CardHeader>
        <CardContent>
          <Form {...form}>
            <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-8">
              <FormField
                control={form.control}
                name="taskTitle"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Task Title</FormLabel>
                    <FormControl>
                      <Input placeholder="e.g., Design a new landing page" {...field} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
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
              <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
                 <FormField
                    control={form.control}
                    name="priority"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Priority</FormLabel>
                        <Select onValueChange={field.onChange} defaultValue={field.value}>
                          <FormControl>
                            <SelectTrigger>
                              <SelectValue placeholder="Select a priority" />
                            </SelectTrigger>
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
                  <FormField
                    control={form.control}
                    name="assignModerator"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Assign Moderator</FormLabel>
                        <Select onValueChange={field.onChange} defaultValue={field.value || undefined}>
                          <FormControl>
                            <SelectTrigger>
                              <SelectValue placeholder={isUsersLoading ? "Loading..." : "Select a moderator"} />
                            </SelectTrigger>
                          </FormControl>
                          <SelectContent>
                            {moderators.map(mod => (
                                <SelectItem key={mod.uid} value={mod.uid}>{mod.displayName}</SelectItem>
                            ))}
                          </SelectContent>
                        </Select>
                         <FormDescription>Optional</FormDescription>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                  <FormField
                    control={form.control}
                    name="assignDesigner"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Assign Designer</FormLabel>
                        <Select onValueChange={field.onChange} defaultValue={field.value || undefined}>
                          <FormControl>
                            <SelectTrigger>
                              <SelectValue placeholder={isUsersLoading ? "Loading..." : "Select a designer"} />
                            </SelectTrigger>
                            </FormControl>
                          <SelectContent>
                             {designers.map(des => (
                                <SelectItem key={des.uid} value={des.uid}>{des.displayName}</SelectItem>
                            ))}
                          </SelectContent>
                        </Select>
                        <FormDescription>Optional</FormDescription>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
              </div>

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
