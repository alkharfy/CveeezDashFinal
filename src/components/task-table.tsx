
"use client";

import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from "@/components/ui/tooltip";
import type { Task, TaskPriority, TaskStatus, User } from "@/lib/types";
import { format } from 'date-fns';
import { cn } from "@/lib/utils";
import { ChevronUp, ArrowUp, AlertCircle, ChevronsUp, Shield, User as UserIcon, Brush } from 'lucide-react';
import { useEffect, useState } from "react";
import { collection, getDocs, doc, getDoc } from "firebase/firestore";
import { db } from "@/lib/firebase";
import { Skeleton } from "./ui/skeleton";


const priorityIcons: Record<TaskPriority, React.ReactNode> = {
    low: <ChevronUp className="h-4 w-4 text-gray-500" />,
    medium: <ArrowUp className="h-4 w-4 text-orange-500" />,
    high: <ChevronsUp className="h-4 w-4 text-red-500" />,
    urgent: <AlertCircle className="h-4 w-4 text-red-700" />,
};

const statusColors: Record<TaskStatus, string> = {
    new: "bg-blue-100 text-blue-800 dark:bg-blue-900/50 dark:text-blue-300",
    in_progress: "bg-yellow-100 text-yellow-800 dark:bg-yellow-900/50 dark:text-yellow-300",
    waiting: "bg-orange-100 text-orange-800 dark:bg-orange-900/50 dark:text-orange-300",
    done: "bg-green-100 text-green-800 dark:bg-green-900/50 dark:text-green-300",
    cancelled: "bg-red-100 text-red-800 dark:bg-red-900/50 dark:text-red-300",
}

const roleIcons = {
    moderator: <UserIcon className="h-3 w-3" />,
    designer: <Brush className="h-3 w-3" />,
    admin: <Shield className="h-3 w-3" />,
    client: <UserIcon className="h-3 w-3" />,
}

const UserAvatar = ({ uid }: { uid: string | null | undefined }) => {
    const [user, setUser] = useState<User | null>(null);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        if (!uid) {
            setLoading(false);
            return;
        };
        const fetchUser = async () => {
            setLoading(true);
            try {
                const userDoc = await getDoc(doc(db, "users", uid));
                if (userDoc.exists()) {
                    setUser(userDoc.data() as User);
                } else {
                    setUser(null);
                }
            } catch (error) {
                console.error("Error fetching user:", error);
                setUser(null);
            } finally {
                setLoading(false);
            }
        };
        fetchUser();
    }, [uid]);

    if (loading || !user) {
      return <Avatar className="h-6 w-6 border-2 border-background"><Skeleton className="h-full w-full rounded-full" /></Avatar>;
    }

    const getInitials = (name?: string) => {
        if (!name) return '?';
        return name.split(' ').map(n => n[0]).join('').substring(0, 2).toUpperCase();
    }

    return (
        <TooltipProvider>
            <Tooltip>
                <TooltipTrigger>
                    <Avatar className="h-6 w-6 border-2 border-background">
                         <AvatarImage src={user.photoURL ?? ''} alt={user.displayName ?? ''} data-ai-hint="user avatar" />
                        <AvatarFallback className="text-xs">{getInitials(user.displayName)}</AvatarFallback>
                    </Avatar>
                </TooltipTrigger>
                <TooltipContent>
                    <div className="flex items-center gap-2">
                        {user.role && roleIcons[user.role]}
                        <p>{user.displayName}</p>
                    </div>
                </TooltipContent>
            </Tooltip>
        </TooltipProvider>
    );
};

export default function TaskTable({ tasks, loading }: { tasks: Task[], loading?: boolean }) {
    if (loading) {
        return (
            <div className="space-y-2">
                {[...Array(5)].map((_, i) => <Skeleton key={i} className="h-12 w-full" />)}
            </div>
        )
    }

    if (tasks.length === 0) {
        return <div className="text-center text-muted-foreground py-8">No tasks found.</div>
    }

    const formatDate = (date: any) => {
        if (!date) return 'N/A';
        const d = date.toDate ? date.toDate() : new Date(date);
        return format(d, 'MMM d, yyyy');
    }

  return (
    <Table>
      <TableHeader>
        <TableRow>
          <TableHead className="w-[50px]">P</TableHead>
          <TableHead>Title</TableHead>
          <TableHead className="hidden md:table-cell">Status</TableHead>
          <TableHead className="hidden lg:table-cell">Due Date</TableHead>
          <TableHead className="text-right">Assignees</TableHead>
        </TableRow>
      </TableHeader>
      <TableBody>
        {tasks.map((task) => (
          <TableRow key={task.taskId}>
            <TableCell>
                <TooltipProvider>
                    <Tooltip>
                        <TooltipTrigger>{priorityIcons[task.priority]}</TooltipTrigger>
                        <TooltipContent><p className="capitalize">{task.priority}</p></TooltipContent>
                    </Tooltip>
                </TooltipProvider>
            </TableCell>
            <TableCell className="font-medium">{task.title}</TableCell>
            <TableCell className="hidden md:table-cell">
              <Badge variant="outline" className={cn("border capitalize", statusColors[task.status])}>
                {task.status.replace(/_/g, ' ')}
              </Badge>
            </TableCell>
            <TableCell className="hidden lg:table-cell">
                {formatDate(task.dueDate)}
            </TableCell>
            <TableCell className="text-right">
              <div className="flex items-center justify-end -space-x-2">
                <UserAvatar uid={task.assignees.moderatorId} />
                <UserAvatar uid={task.assignees.designerId} />
              </div>
            </TableCell>
          </TableRow>
        ))}
      </TableBody>
    </Table>
  );
}
