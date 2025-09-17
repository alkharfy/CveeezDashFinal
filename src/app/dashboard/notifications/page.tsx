"use client";

import { useState } from 'react';
import { useAuth } from '@/hooks/use-auth';
import { mockNotifications } from '@/lib/mock-data';
import type { Notification } from '@/lib/types';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Bell, Check } from 'lucide-react';
import { cn } from '@/lib/utils';
import { formatDistanceToNow } from 'date-fns';


export default function NotificationsPage() {
    const { user } = useAuth();
    const [notifications, setNotifications] = useState<Notification[]>(
        user ? mockNotifications.filter(n => n.to === user.uid) : []
    );

    const markAsRead = (id: string) => {
        setNotifications(current => 
            current.map(n => n.id === id ? { ...n, isRead: true } : n)
        );
    };

    const markAllAsRead = () => {
        setNotifications(current => current.map(n => ({ ...n, isRead: true })));
    };
    
    return (
        <div className="space-y-4">
            <div className="flex items-center justify-between">
                <h1 className="text-3xl font-bold tracking-tight font-headline">Notifications</h1>
                <Button onClick={markAllAsRead} variant="outline" size="sm">
                    <Check className="mr-2 h-4 w-4" />
                    Mark all as read
                </Button>
            </div>
            <Card>
                <CardHeader>
                    <CardTitle>Your Alerts</CardTitle>
                </CardHeader>
                <CardContent>
                    <div className="space-y-4">
                        {notifications.length > 0 ? notifications.map(notification => (
                            <div key={notification.id} className={cn("flex items-start gap-4 p-4 rounded-lg border", !notification.isRead && "bg-secondary")}>
                                <div className={cn("p-2 rounded-full", !notification.isRead ? "bg-primary/10 text-primary" : "bg-muted text-muted-foreground")}>
                                    <Bell className="h-5 w-5" />
                                </div>
                                <div className="flex-1 space-y-1">
                                    <p className="text-sm font-medium">{notification.title}</p>
                                    <p className="text-sm text-muted-foreground">{notification.body}</p>
                                    <p className="text-xs text-muted-foreground">{formatDistanceToNow(notification.createdAt, { addSuffix: true })}</p>
                                </div>
                                {!notification.isRead && (
                                    <Button onClick={() => markAsRead(notification.id)} variant="ghost" size="sm">Mark as read</Button>
                                )}
                            </div>
                        )) : (
                           <div className="text-center text-muted-foreground py-8">No new notifications.</div>
                        )}
                    </div>
                </CardContent>
            </Card>
        </div>
    );
}
