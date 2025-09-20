
"use client";

import { useAuth } from '@/hooks/use-auth';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import type { Task, User } from '@/lib/types';
import AiSummaryCard from '@/components/ai-summary-card';
import { Activity, CheckCircle, Clock, ListTodo, Users, AlertTriangle } from 'lucide-react';
import TaskTable from '@/components/task-table';
import { useState, useEffect } from 'react';
import { collection, query, where, onSnapshot, getCountFromServer, orderBy, limit } from "firebase/firestore";
import { db } from '@/lib/firebase';
import { Skeleton } from '@/components/ui/skeleton';

export default function DashboardPage() {
  const { user, isLoading: isAuthLoading } = useAuth();
  const [tasks, setTasks] = useState<Task[]>([]);
  const [userTasks, setUserTasks] = useState<Task[]>([]);
  const [recentTasks, setRecentTasks] = useState<Task[]>([]);
  const [stats, setStats] = useState<any>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!user) return;
    
    setLoading(true);

    const fetchStats = async () => {
      const tasksCollection = collection(db, "tasks");
      const usersCollection = collection(db, "users");
      
      let newStats: any = {};

      if (user.role === 'admin') {
        const totalTasksSnap = await getCountFromServer(tasksCollection);
        const inProgressSnap = await getCountFromServer(query(tasksCollection, where('status', '==', 'in_progress')));
        const totalUsersSnap = await getCountFromServer(usersCollection);
        const overdueSnap = await getCountFromServer(query(tasksCollection, where('dueDate', '<', new Date()), where('status', 'in', ['new', 'in_progress', 'waiting'])));

        newStats = {
          totalTasks: totalTasksSnap.data().count,
          inProgress: inProgressSnap.data().count,
          totalUsers: totalUsersSnap.data().count,
          overdue: overdueSnap.data().count,
        };
        
        const q = query(tasksCollection, orderBy('createdAt', 'desc'), limit(5));
        const unsubscribe = onSnapshot(q, (snapshot) => {
            const tasksData = snapshot.docs.map(doc => ({...doc.data(), taskId: doc.id} as Task));
            setTasks(tasksData); // for AI summary
            setRecentTasks(tasksData);
        });
        setStats(newStats);
        setLoading(false);
        return unsubscribe;

      } else {
        const roleField = user.role === 'moderator' ? 'assignees.moderatorId' : 'assignees.designerId';
        const userTasksQuery = query(tasksCollection, where(roleField, '==', user.uid));
        
        const assignedSnap = await getCountFromServer(userTasksQuery);
        const inProgressSnap = await getCountFromServer(query(userTasksQuery, where('status', '==', 'in_progress')));
        const overdueSnap = await getCountFromServer(query(userTasksQuery, where('dueDate', '<', new Date()), where('status', 'in', ['new', 'in_progress', 'waiting'])));

        newStats = {
          assignedTasks: assignedSnap.data().count,
          inProgress: inProgressSnap.data().count,
          overdue: overdueSnap.data().count,
        };
        
        if (user.role === 'moderator') {
            const completedSnap = await getCountFromServer(query(userTasksQuery, where('status', '==', 'done')));
            newStats.completed = completedSnap.data().count;
        } else { // designer
            const waitingSnap = await getCountFromServer(query(userTasksQuery, where('status', '==', 'waiting')));
            newStats.waiting = waitingSnap.data().count;
        }

        const unsubscribe = onSnapshot(query(userTasksQuery, orderBy('createdAt', 'desc'), limit(5)), (snapshot) => {
            const tasksData = snapshot.docs.map(doc => ({...doc.data(), taskId: doc.id} as Task));
            setUserTasks(tasksData);
        });
        setStats(newStats);
        setLoading(false);
        return unsubscribe;
      }
    };

    let unsubscribe: (() => void) | undefined;
    fetchStats().then(unsub => unsubscribe = unsub);
    
    return () => {
        if (unsubscribe) {
            unsubscribe();
        }
    }
  }, [user]);

  if (isAuthLoading || loading || !user || !stats) {
    return (
        <div className="flex-1 space-y-4">
          <div className="flex items-center justify-between space-y-2">
            <Skeleton className="h-10 w-1/3" />
          </div>
          <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
            <Skeleton className="h-24" />
            <Skeleton className="h-24" />
            <Skeleton className="h-24" />
            <Skeleton className="h-24" />
          </div>
          <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-7">
            <Card className="lg:col-span-4">
              <CardHeader><Skeleton className="h-8 w-1/4" /></CardHeader>
              <CardContent><Skeleton className="h-48" /></CardContent>
            </Card>
            <div className="lg:col-span-3">
              <Skeleton className="h-64" />
            </div>
          </div>
        </div>
      );
  }
  
  const renderAdminDashboard = () => (
    <>
      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Total Tasks</CardTitle>
            <ListTodo className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{stats.totalTasks}</div>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">In Progress</CardTitle>
            <Activity className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{stats.inProgress}</div>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Total Users</CardTitle>
            <Users className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{stats.totalUsers}</div>
          </CardContent>
        </Card>
         <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Overdue Tasks</CardTitle>
            <AlertTriangle className="h-4 w-4 text-destructive" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-destructive">{stats.overdue}</div>
          </CardContent>
        </Card>
      </div>
      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-7">
        <Card className="lg:col-span-4">
          <CardHeader>
            <CardTitle>Recent Tasks</CardTitle>
          </CardHeader>
          <CardContent>
            <TaskTable tasks={recentTasks} />
          </CardContent>
        </Card>
        <div className="lg:col-span-3">
            <AiSummaryCard tasks={tasks} />
        </div>
      </div>
    </>
  );

  const renderUserDashboard = (role: 'moderator' | 'designer') => (
     <>
      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">My Tasks</CardTitle>
            <ListTodo className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{stats.assignedTasks}</div>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">In Progress</CardTitle>
            <Activity className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{stats.inProgress}</div>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">{role === 'moderator' ? 'Completed by Me' : 'Waiting for Review'}</CardTitle>
            {role === 'moderator' ? <CheckCircle className="h-4 w-4 text-muted-foreground" /> : <Clock className="h-4 w-4 text-muted-foreground" />}
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{role === 'moderator' ? stats.completed : stats.waiting}</div>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Overdue Tasks</CardTitle>
            <AlertTriangle className="h-4 w-4 text-destructive" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-destructive">{stats.overdue}</div>
          </CardContent>
        </Card>
      </div>
       <div className="grid gap-4 mt-4">
        <Card>
          <CardHeader>
            <CardTitle>My Recent Tasks</CardTitle>
          </CardHeader>
          <CardContent>
             <TaskTable tasks={userTasks} />
          </CardContent>
        </Card>
      </div>
    </>
  )

  return (
    <div className="flex-1 space-y-4">
      <div className="flex items-center justify-between space-y-2">
        <h1 className="text-3xl font-bold tracking-tight font-headline">Welcome, {user.displayName}!</h1>
      </div>
      {user.role === 'admin' && renderAdminDashboard()}
      {user.role === 'moderator' && renderUserDashboard('moderator')}
      {user.role === 'designer' && renderUserDashboard('designer')}
    </div>
  );
}
