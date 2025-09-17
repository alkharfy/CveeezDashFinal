"use client";

import { useMemo, useState } from 'react';
import TaskTable from '@/components/task-table';
import { mockTasks } from '@/lib/mock-data';
import type { Task } from '@/lib/types';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { useAuth } from '@/hooks/use-auth';
import { useRouter } from 'next/navigation';

export default function MyTasksPage() {
    const { user } = useAuth();
    const router = useRouter();
    const [tasks] = useState<Task[]>(mockTasks);

    if (user?.role !== 'moderator' && user?.role !== 'designer') {
      // Or show an unauthorized message
      if (typeof window !== 'undefined') {
        router.push('/dashboard');
      }
      return null;
    }

    const myTasks = useMemo(() => {
        if (!user) return [];
        return tasks.filter(task => {
            if (user.role === 'moderator') {
                return task.assignees.moderatorId === user.uid || task.creator.uid === user.uid;
            }
            if (user.role === 'designer') {
                return task.assignees.designerId === user.uid;
            }
            return false;
        });
    }, [tasks, user]);

    return (
        <div className="space-y-4">
            <h1 className="text-3xl font-bold tracking-tight font-headline">My Tasks</h1>
            <Card>
                <CardHeader>
                    <CardTitle>My Assigned & Created Tasks</CardTitle>
                </CardHeader>
                <CardContent>
                    <TaskTable tasks={myTasks} />
                </CardContent>
            </Card>
        </div>
    );
}
