"use client";

import { useState, useMemo } from 'react';
import TaskTable from '@/components/task-table';
import { mockTasks } from '@/lib/mock-data';
import type { Task, TaskStatus, TaskPriority } from '@/lib/types';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { useAuth } from '@/hooks/use-auth';
import { useRouter } from 'next/navigation';

export default function AllTasksPage() {
    const { user } = useAuth();
    const router = useRouter();
    const [tasks] = useState<Task[]>(mockTasks);
    const [searchTerm, setSearchTerm] = useState('');
    const [statusFilter, setStatusFilter] = useState<TaskStatus | 'all'>('all');
    const [priorityFilter, setPriorityFilter] = useState<TaskPriority | 'all'>('all');

    if (user?.role !== 'admin') {
      // Or show an unauthorized message
      if (typeof window !== 'undefined') {
        router.push('/dashboard');
      }
      return null;
    }

    const filteredTasks = useMemo(() => {
        return tasks.filter(task => {
            const matchesSearch = searchTerm === '' || 
                task.title.toLowerCase().includes(searchTerm.toLowerCase()) ||
                task.client?.name?.toLowerCase().includes(searchTerm.toLowerCase()) ||
                task.client?.phone?.includes(searchTerm);

            const matchesStatus = statusFilter === 'all' || task.status === statusFilter;
            const matchesPriority = priorityFilter === 'all' || task.priority === priorityFilter;

            return matchesSearch && matchesStatus && matchesPriority;
        });
    }, [tasks, searchTerm, statusFilter, priorityFilter]);

    return (
        <div className="space-y-4">
            <h1 className="text-3xl font-bold tracking-tight font-headline">All Tasks</h1>
            <Card>
                <CardHeader>
                    <CardTitle>Task List</CardTitle>
                    <div className="mt-4 flex flex-col md:flex-row gap-4">
                        <Input
                            placeholder="Search by title, client..."
                            value={searchTerm}
                            onChange={(e) => setSearchTerm(e.target.value)}
                            className="max-w-sm"
                        />
                         <Select onValueChange={(value: TaskStatus | 'all') => setStatusFilter(value)} value={statusFilter}>
                            <SelectTrigger className="w-full md:w-[180px]">
                                <SelectValue placeholder="Filter by status" />
                            </SelectTrigger>
                            <SelectContent>
                                <SelectItem value="all">All Statuses</SelectItem>
                                <SelectItem value="new">New</SelectItem>
                                <SelectItem value="in_progress">In Progress</SelectItem>
                                <SelectItem value="waiting">Waiting</SelectItem>
                                <SelectItem value="done">Done</SelectItem>
                                <SelectItem value="cancelled">Cancelled</SelectItem>
                            </SelectContent>
                        </Select>
                        <Select onValueChange={(value: TaskPriority | 'all') => setPriorityFilter(value)} value={priorityFilter}>
                            <SelectTrigger className="w-full md:w-[180px]">
                                <SelectValue placeholder="Filter by priority" />
                            </SelectTrigger>
                            <SelectContent>
                                <SelectItem value="all">All Priorities</SelectItem>
                                <SelectItem value="low">Low</SelectItem>
                                <SelectItem value="medium">Medium</SelectItem>
                                <SelectItem value="high">High</SelectItem>
                                <SelectItem value="urgent">Urgent</SelectItem>
                            </SelectContent>
                        </Select>
                    </div>
                </CardHeader>
                <CardContent>
                    <TaskTable tasks={filteredTasks} />
                </CardContent>
            </Card>
        </div>
    );
}
