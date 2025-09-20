
'use client';

import { useAuth } from '@/hooks/use-auth';
import { useRouter } from 'next/navigation';
import { useEffect } from 'react';

export default function UserManagementPage() {
  const { user, loading } = useAuth();
  const router = useRouter();

  useEffect(() => {
    if (!loading && user?.role !== 'admin') {
      router.push('/dashboard');
    }
  }, [user, loading, router]);

  if (loading || !user || user.role !== 'admin') {
    return <p>Loading or unauthorized...</p>; // Or a proper skeleton/loader
  }

  return (
    <div className="flex-1 space-y-4">
      <h1 className="text-3xl font-bold tracking-tight font-headline">User Management</h1>
      <p>Here you can manage all the users in the system.</p>
       {/* User table will go here */}
    </div>
  );
}

    