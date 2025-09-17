"use client";

import { useAuth } from '@/hooks/use-auth';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { mockTasks, mockUsers } from '@/lib/mock-data';
import type { Task } from '@/lib/types';
import AiSummaryCard from '@/components/ai-summary-card';
import { Activity, CheckCircle, Clock, ListTodo, Users, AlertTriangle } from 'lucide-react';
import TaskTable from '@/components/task-table';
import { useState, useEffect } from 'react';

export default function DashboardPage() {
  const { user } = useAuth();
  const [tasks, setTasks] = useState<Task[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    // Simulate data fetching
    setTasks(mockTasks);
    setLoading(false);
  }, []);

  if (loading || !user) {
    return <div>Loading dashboard...</div>;
  }
  
  const userTasks = tasks.filter(task => 
    (user.role === 'moderator' && task.assignees.moderatorId === user.uid) ||
    (user.role === 'designer' && task.assignees.designerId === user.uid)
  );

  const stats = {
    admin: {
      totalTasks: tasks.length,
      inProgress: tasks.filter(t => t.status === 'in_progress').length,
      totalUsers: mockUsers.length,
      overdue: tasks.filter(t => t.dueDate && t.dueDate < new Date() && t.status !== 'done' && t.status !== 'cancelled').length,
    },
    moderator: {
      assignedTasks: userTasks.length,
      inProgress: userTasks.filter(t => t.status === 'in_progress').length,
      completed: userTasks.filter(t => t.status === 'done').length,
       overdue: userTasks.filter(t => t.dueDate && t.dueDate < new Date() && t.status !== 'done' && t.status !== 'cancelled').length,
    },
    designer: {
      assignedTasks: userTasks.length,
      inProgress: userTasks.filter(t => t.status === 'in_progress').length,
      waiting: userTasks.filter(t => t.status === 'waiting').length,
      overdue: userTasks.filter(t => t.dueDate && t.dueDate < new Date() && t.status !== 'done' && t.status !== 'cancelled').length,
    },
  };
  
  const recentTasks = [...tasks]
    .sort((a, b) => b.createdAt.getTime() - a.createdAt.getTime())
    .slice(0, 5);


  const renderAdminDashboard = () => (
    <>
      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Total Tasks</CardTitle>
            <ListTodo className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{stats.admin.totalTasks}</div>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">In Progress</CardTitle>
            <Activity className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{stats.admin.inProgress}</div>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Total Users</CardTitle>
            <Users className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{stats.admin.totalUsers}</div>
          </CardContent>
        </Card>
         <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Overdue Tasks</CardTitle>
            <AlertTriangle className="h-4 w-4 text-destructive" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-destructive">{stats.admin.overdue}</div>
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
            <div className="text-2xl font-bold">{stats[role].assignedTasks}</div>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">In Progress</CardTitle>
            <Activity className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{stats[role].inProgress}</div>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">{role === 'moderator' ? 'Completed by Me' : 'Waiting for Review'}</CardTitle>
            {role === 'moderator' ? <CheckCircle className="h-4 w-4 text-muted-foreground" /> : <Clock className="h-4 w-4 text-muted-foreground" />}
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{role === 'moderator' ? stats.moderator.completed : stats.designer.waiting}</div>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Overdue Tasks</CardTitle>
            <AlertTriangle className="h-4 w-4 text-destructive" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-destructive">{stats[role].overdue}</div>
          </CardContent>
        </Card>
      </div>
       <div className="grid gap-4 mt-4">
        <Card>
          <CardHeader>
            <CardTitle>My Recent Tasks</CardTitle>
          </CardHeader>
          <CardContent>
             <TaskTable tasks={userTasks.slice(0, 5)} />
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
