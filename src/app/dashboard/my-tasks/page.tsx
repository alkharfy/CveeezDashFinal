
"use client";

import { useMemo, useState, useEffect } from 'react';
import TaskTable from '@/components/task-table';
import type { Task } from '@/lib/types';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { useAuth } from '@/hooks/use-auth';
import { useRouter } from 'next/navigation';
import { collection, query, where, onSnapshot, orderBy } from 'firebase/firestore';
import { db } from '@/lib/firebase';
import { useToast } from '@/hooks/use-toast';

export default function MyTasksPage() {
    const { user } = useAuth();
    const router = useRouter();
    const { toast } = useToast();
    const [tasks, setTasks] = useState<Task[]>([]);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        if (!user) return;
        if (user.role !== 'moderator' && user.role !== 'designer') return;

        setLoading(true);
        
        const roleField = user.role === 'moderator' ? 'assignees.moderatorId' : 'assignees.designerId';

        const q = query(
            collection(db, "tasks"), 
            where(roleField, '==', user.uid),
            orderBy('createdAt', 'desc')
        );
        
        const unsubscribe = onSnapshot(q, (snapshot) => {
            const tasksData = snapshot.docs.map(doc => ({...doc.data(), taskId: doc.id} as Task));
            setTasks(tasksData);
            setLoading(false);
        }, (error) => {
            console.error("Error fetching tasks: ", error);
            toast({
              title: "Error fetching tasks",
              description: "An index required for this query might be missing. Please contact an administrator if the issue persists.",
              variant: "destructive",
            });
            setLoading(false);
        });

        return () => unsubscribe();
    }, [user, toast]);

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
                    <CardTitle>My Assigned Tasks</CardTitle>
                </CardHeader>
                <CardContent>
                    <TaskTable tasks={tasks} loading={loading}/>
                </CardContent>
            </Card>
        </div>
    );
}
