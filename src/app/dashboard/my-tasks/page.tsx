
"use client";

import { useMemo, useState, useEffect } from 'react';
import TaskTable from '@/components/task-table';
import type { Task } from '@/lib/types';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { useAuth } from '@/hooks/use-auth';
import { useRouter } from 'next/navigation';
import { collection, query, where, onSnapshot } from 'firebase/firestore';
import { db } from '@/lib/firebase';

export default function MyTasksPage() {
    const { user } = useAuth();
    const router = useRouter();
    const [tasks, setTasks] = useState<Task[]>([]);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        if (!user) return;

        setLoading(true);
        const roleField = user.role === 'moderator' ? 'assignees.moderatorId' : 'assignees.designerId';
        const q = query(collection(db, "tasks"), where(roleField, '==', user.uid));
        
        const unsubscribe = onSnapshot(q, (snapshot) => {
            const tasksData = snapshot.docs.map(doc => ({...doc.data(), taskId: doc.id} as Task));
            setTasks(tasksData);
            setLoading(false);
        });

        return () => unsubscribe();
    }, [user]);

    if (user?.role !== 'moderator' && user?.role !== 'designer') {
      if (typeof window !== 'undefined') {
        router.push('/dashboard');
      }
      return null;
    }

    return (
        <div className="space-y-4">
            <h1 className="text-3xl font-bold tracking-tight font-headline">My Tasks</h1>
            <Card>
                <CardHeader>
                    <CardTitle>My Assigned & Created Tasks</CardTitle>
                </CardHeader>
                <CardContent>
                    <TaskTable tasks={tasks} />
                </CardContent>
            </Card>
        </div>
    );
}
