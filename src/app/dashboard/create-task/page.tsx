"use client";

import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import * as z from "zod";
import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import { collection, getDocs, query, where, addDoc, serverTimestamp } from "firebase/firestore";
import { db, auth } from "@/lib/firebase";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { useToast } from "@/hooks/use-toast";
import type { User } from "@/lib/types";

const taskSchema = z.object({
  title: z.string().min(1, "Task Title is required."),
  description: z.string().min(1, "Description is required."),
  priority: z.enum(["low", "medium", "high"]),
  moderatorId: z.string().optional(),
  designerId: z.string().optional(),
});

type TaskFormValues = z.infer<typeof taskSchema>;

export default function CreateTaskPage() {
  const [moderators, setModerators] = useState<User[]>([]);
  const [designers, setDesigners] = useState<User[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const { toast } = useToast();
  const router = useRouter();

  const form = useForm<TaskFormValues>({
    resolver: zodResolver(taskSchema),
    defaultValues: {
      title: "",
      description: "",
      priority: "medium",
      moderatorId: "",
      designerId: "",
    },
  });

  useEffect(() => {
    const fetchUsers = async () => {
      try {
        const usersQuery = query(collection(db, "users"), where("role", "in", ["moderator", "designer"]));
        const querySnapshot = await getDocs(usersQuery);
        const usersData = querySnapshot.docs.map(doc => doc.data() as User);
        setModerators(usersData.filter(u => u.role === 'moderator'));
        setDesigners(usersData.filter(u => u.role === 'designer'));
      } catch (error) {
        toast({
          title: "Error fetching users",
          description: "Could not load moderators and designers.",
          variant: "destructive",
        });
      }
    };
    fetchUsers();
  }, [toast]);

  const onSubmit = async (data: TaskFormValues) => {
    const currentUser = auth.currentUser;
    if (!currentUser) {
      toast({ title: "Authentication Error", description: "You must be logged in to create a task.", variant: "destructive" });
      return;
    }
    
    setIsLoading(true);
    try {
      await addDoc(collection(db, "tasks"), {
        title: data.title,
        description: data.description,
        priority: data.priority,
        assignees: {
          moderatorId: data.moderatorId || null,
          designerId: data.designerId || null,
        },
        status: 'new',
        createdAt: serverTimestamp(),
        creator: {
            uid: currentUser.uid,
            name: currentUser.displayName,
            role: 'admin', // This should be ideally derived from user's custom claims
        }
      });
      toast({
        title: "Success!",
        description: "Task created successfully.",
      });
      form.reset();
      router.push("/dashboard/my-tasks");
    } catch (error: any) {
      toast({
        title: "Failed to create task",
        description: error.message || "An unexpected error occurred.",
        variant: "destructive",
      });
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="space-y-4">
      <h1 className="text-3xl font-bold tracking-tight font-headline">Create New Task</h1>
      <Card>
        <CardHeader>
          <CardTitle>Task Details</CardTitle>
        </CardHeader>
        <CardContent>
          <Form {...form}>
            <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-6">
              <FormField
                control={form.control}
                name="title"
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
                name="moderatorId"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Assign Moderator</FormLabel>
                    <Select onValueChange={field.onChange} defaultValue={field.value}>
                      <FormControl>
                        <SelectTrigger>
                          <SelectValue placeholder="Select a moderator" />
                        </Trigger>
                      </FormControl>
                      <SelectContent>
                        {moderators.map(user => (
                          <SelectItem key={user.uid} value={user.uid}>{user.displayName}</SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <FormField
                control={form.control}
                name="designerId"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Assign Designer</FormLabel>
                    <Select onValueChange={field.onChange} defaultValue={field.value}>
                      <FormControl>
                        <SelectTrigger>
                          <SelectValue placeholder="Select a designer" />
                        </Trigger>
                      </FormControl>
                      <SelectContent>
                        {designers.map(user => (
                          <SelectItem key={user.uid} value={user.uid}>{user.displayName}</SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <Button type="submit" disabled={isLoading || !form.formState.isValid}>
                {isLoading ? "Creating..." : "Create Task"}
              </Button>
            </form>
          </Form>
        </CardContent>
      </Card>
    </div>
  );
}