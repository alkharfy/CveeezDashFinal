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
import { mockUsers } from "@/lib/mock-data";
import { useAuth } from "@/hooks/use-auth";
import { useRouter } from "next/navigation";
import { useToast } from "@/hooks/use-toast";

const formSchema = z.object({
  title: z.string().min(5, "Title must be at least 5 characters.").max(100),
  description: z.string().optional(),
  priority: z.enum(["low", "medium", "high", "urgent"]),
  moderatorId: z.string().optional(),
  designerId: z.string().optional(),
});

export default function CreateTaskPage() {
  const { user } = useAuth();
  const router = useRouter();
  const { toast } = useToast();

  const form = useForm<z.infer<typeof formSchema>>({
    resolver: zodResolver(formSchema),
    defaultValues: {
      title: "",
      description: "",
      priority: "medium",
    },
  });

  if (user?.role !== 'admin' && user?.role !== 'moderator') {
    if(typeof window !== "undefined") router.push('/dashboard');
    return null;
  }

  const moderators = mockUsers.filter(u => u.role === 'moderator');
  const designers = mockUsers.filter(u => u.role === 'designer');

  function onSubmit(values: z.infer<typeof formSchema>) {
    console.log("New Task Data:", { ...values, creatorId: user?.uid });
    toast({
        title: "Task Created!",
        description: `The task "${values.title}" has been successfully created.`,
    })
    router.push('/dashboard');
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
                name="title"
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
                            <SelectItem value="urgent">Urgent</SelectItem>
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
                    name="designerId"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Assign Designer</FormLabel>
                        <Select onValueChange={field.onChange} defaultValue={field.value}>
                          <FormControl>
                            <SelectTrigger>
                              <SelectValue placeholder="Select a designer" />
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

              <Button type="submit">Create Task</Button>
            </form>
          </Form>
        </CardContent>
      </Card>
    </div>
  );
}
