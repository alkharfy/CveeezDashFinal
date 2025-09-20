
"use client";

import { useState, useEffect } from 'react';
import { useAuth } from '@/hooks/use-auth';
import type { Notification } from '@/lib/types';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Bell, Check } from 'lucide-react';
import { cn } from '@/lib/utils';
import { formatDistanceToNow } from 'date-fns';
import { collection, query, where, onSnapshot, doc, updateDoc, writeBatch, getDocs } from 'firebase/firestore';
import { db } from '@/lib/firebase';

export default function NotificationsPage() {
    const { user } = useAuth();
    const [notifications, setNotifications] = useState<Notification[]>([]);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        if (!user) return;
        setLoading(true);
        const q = query(collection(db, "notifications"), where("to", "==", user.uid));
        const unsubscribe = onSnapshot(q, (snapshot) => {
            const notifs = snapshot.docs.map(doc => ({...doc.data(), id: doc.id} as Notification)).sort((a,b) => b.createdAt.toMillis() - a.createdAt.toMillis());
            setNotifications(notifs);
            setLoading(false);
        });
        return () => unsubscribe();
    }, [user]);

    const markAsRead = async (id: string) => {
        if(!user) return;
        const notifRef = doc(db, "notifications", id);
        await updateDoc(notifRef, { isRead: true });
    };

    const markAllAsRead = async () => {
        if(!user) return;
        const batch = writeBatch(db);
        const q = query(collection(db, "notifications"), where("to", "==", user.uid), where("isRead", "==", false));
        const snapshot = await getDocs(q);
        snapshot.forEach(document => {
            batch.update(document.ref, { isRead: true });
        });
        await batch.commit();
    };
    
    return (
        <div className="space-y-4">
            <div className="flex items-center justify-between">
                <h1 className="text-3xl font-bold tracking-tight font-headline">Notifications</h1>
                <Button onClick={markAllAsRead} variant="outline" size="sm" disabled={notifications.filter(n => !n.isRead).length === 0}>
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
                        {loading ? <p>Loading notifications...</p> : notifications.length > 0 ? notifications.map(notification => (
                            <div key={notification.id} className={cn("flex items-start gap-4 p-4 rounded-lg border", !notification.isRead && "bg-secondary")}>
                                <div className={cn("p-2 rounded-full", !notification.isRead ? "bg-primary/10 text-primary" : "bg-muted text-muted-foreground")}>
                                    <Bell className="h-5 w-5" />
                                </div>
                                <div className="flex-1 space-y-1">
                                    <p className="text-sm font-medium">{notification.title}</p>
                                    <p className="text-sm text-muted-foreground">{notification.body}</p>
                                    <p className="text-xs text-muted-foreground">{formatDistanceToNow(notification.createdAt.toDate(), { addSuffix: true })}</p>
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

    