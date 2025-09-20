
"use client";

import { useAuth } from '@/hooks/use-auth';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Badge } from '@/components/ui/badge';
import type { Timestamp } from 'firebase/firestore';

export default function ProfilePage() {
  const { user } = useAuth();

  if (!user) {
    return <div>Loading profile...</div>;
  }

  const getInitials = (name?: string) => {
    if (!name) return 'U';
    return name.split(' ').map(n => n[0]).join('').substring(0, 2).toUpperCase();
  }
  
  const formatDate = (timestamp?: Timestamp) => {
    if (!timestamp) return 'N/A';
    return timestamp.toDate().toLocaleDateString();
  }


  return (
    <div className="space-y-4">
      <h1 className="text-3xl font-bold tracking-tight font-headline">My Profile</h1>
      <Card className="max-w-2xl">
        <CardHeader>
          <div className="flex items-center gap-4">
            <Avatar className="h-20 w-20">
              <AvatarImage src={user.photoURL ?? ''} alt={user.displayName ?? ""} data-ai-hint="user avatar" />
              <AvatarFallback className="text-2xl">{getInitials(user.displayName)}</AvatarFallback>
            </Avatar>
            <div>
              <CardTitle className="text-2xl">{user.displayName}</CardTitle>
              <CardDescription>{user.email}</CardDescription>
            </div>
          </div>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-sm">
            <div className="space-y-1">
              <p className="text-muted-foreground">User ID</p>
              <p className="font-mono text-xs">{user.uid}</p>
            </div>
            <div className="space-y-1">
              <p className="text-muted-foreground">Role</p>
              <div>
                <Badge variant="secondary" className="capitalize">{user.role}</Badge>
              </div>
            </div>
             <div className="space-y-1">
              <p className="text-muted-foreground">Status</p>
              <div>
                <Badge variant={user.status === 'active' ? 'default' : 'destructive'} className="capitalize bg-green-500 text-white">{user.status}</Badge>
              </div>
            </div>
            <div className="space-y-1">
              <p className="text-muted-foreground">Member Since</p>
              <p>{formatDate(user.createdAt)}</p>
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}

    