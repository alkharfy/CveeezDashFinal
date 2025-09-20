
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

        setLoading(true);
        
        let q;
        // Queries for moderators and designers are simplified to order by 'createdAt' 
        // which is supported by default single-field indexes, avoiding composite index errors.
        if (user.role === 'moderator') {
          q = query(
            collection(db, "tasks"), 
            where('assignees.moderatorId', '==', user.uid),
            orderBy('createdAt', 'desc')
          );
        } else { // designer
          q = query(collection(db, "tasks"), where('assignees.designerId', '==', user.uid), orderBy('createdAt', 'desc'));
        }
        
        const unsubscribe = onSnapshot(q, (snapshot) => {
            const tasksData = snapshot.docs.map(doc => ({...doc.data(), taskId: doc.id} as Task));
            setTasks(tasksData);
            setLoading(false);
        }, (error) => {
            console.error("Error fetching tasks: ", error);
            toast({
              title: "Error fetching tasks",
              description: "An index required for this query is missing or your network connection is unstable. Please contact an administrator if the issue persists.",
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
                    <CardTitle>My Assigned & Created Tasks</CardTitle>
                </CardHeader>
                <CardContent>
                    <TaskTable tasks={tasks} loading={loading}/>
                </CardContent>
            </Card>
        </div>
    );
}

    