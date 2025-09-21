
"use client";

import { SidebarTrigger } from '@/components/ui/sidebar';
import UserNav from '@/components/user-nav';
import { Button } from '@/components/ui/button';
import Link from 'next/link';
import { PlusCircle } from 'lucide-react';
import { useAuth } from '@/hooks/use-auth';

export default function DashboardHeader() {
  const { user } = useAuth();
  const canCreateTask = user?.role === 'admin' || user?.role === 'moderator';

  return (
    <header className="sticky top-0 z-10 flex h-14 items-center gap-4 border-b bg-background px-4 sm:static sm:h-auto sm:border-0 sm:bg-transparent sm:px-6">
      <SidebarTrigger className="sm:hidden" />
      <div className="flex-1">
        {/* Placeholder for breadcrumbs or page title */}
      </div>
      <div className="flex items-center gap-4">
        {canCreateTask && (
            <Link href="/dashboard/create-task" passHref>
                <Button size="sm" className="flex items-center bg-primary text-primary-foreground hover:bg-primary/90">
                    <PlusCircle className="mr-2 h-4 w-4" />
                    Create Task
                </Button>
            </Link>
        )}
        <UserNav />
      </div>
    </header>
  );
}
