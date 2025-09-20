
"use client";

import { useState, useMemo, useEffect } from 'react';
import TaskTable from '@/components/task-table';
import type { Task, TaskStatus, TaskPriority } from '@/lib/types';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { useAuth } from '@/hooks/use-auth';
import { useRouter } from 'next/navigation';
import { collection, query, onSnapshot, where, QueryConstraint } from 'firebase/firestore';
import { db } from '@/lib/firebase';

export default function AllTasksPage() {
    const { user } = useAuth();
    const router = useRouter();
    const [tasks, setTasks] = useState<Task[]>([]);
    const [searchTerm, setSearchTerm] = useState('');
    const [statusFilter, setStatusFilter] = useState<TaskStatus | 'all'>('all');
    const [priorityFilter, setPriorityFilter] = useState<TaskPriority | 'all'>('all');
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        if (user?.role !== 'admin') {
            return;
        }
        setLoading(true);

        const constraints: QueryConstraint[] = [];
        if (statusFilter !== 'all') {
            constraints.push(where('status', '==', statusFilter));
        }
        if (priorityFilter !== 'all') {
            constraints.push(where('priority', '==', priorityFilter));
        }

        const q = query(collection(db, "tasks"), ...constraints);

        const unsubscribe = onSnapshot(q, (snapshot) => {
            let tasksData = snapshot.docs.map(doc => ({ ...doc.data(), taskId: doc.id } as Task));
            
            if (searchTerm) {
                 tasksData = tasksData.filter(task => 
                    task.title.toLowerCase().includes(searchTerm.toLowerCase()) ||
                    task.client?.name?.toLowerCase().includes(searchTerm.toLowerCase())
                );
            }

            setTasks(tasksData);
            setLoading(false);
        });

        return () => unsubscribe();
    }, [user, searchTerm, statusFilter, priorityFilter]);

    if (user?.role !== 'admin') {
      if (typeof window !== 'undefined') {
        router.push('/dashboard');
      }
      return null;
    }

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
                    <TaskTable tasks={tasks} loading={loading} />
                </CardContent>
            </Card>
        </div>
    );
}

    