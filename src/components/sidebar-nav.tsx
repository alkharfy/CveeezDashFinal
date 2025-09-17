
"use client";

import { usePathname } from 'next/navigation';
import { useAuth } from '@/hooks/use-auth';
import { 
  LayoutDashboard, 
  ListTodo, 
  CheckSquare, 
  Bell, 
  UserCircle, 
  PlusCircle,
  Users
} from 'lucide-react';
import {
  SidebarContent,
  SidebarHeader,
  SidebarMenu,
  SidebarMenuItem,
  SidebarMenuButton,
  SidebarFooter
} from '@/components/ui/sidebar';
import Link from 'next/link';

const SidebarNav = () => {
  const pathname = usePathname();
  const { user } = useAuth();

  const menuItems = [
    { href: '/dashboard', label: 'Dashboard', icon: LayoutDashboard, roles: ['admin', 'moderator', 'designer'] },
    { href: '/dashboard/my-tasks', label: 'My Tasks', icon: CheckSquare, roles: ['moderator', 'designer'] },
    { href: '/dashboard/tasks', label: 'All Tasks', icon: ListTodo, roles: ['admin'] },
    { href: '/dashboard/create-task', label: 'Create Task', icon: PlusCircle, roles: ['admin', 'moderator'] },
    { href: '/dashboard/users', label: 'Users', icon: Users, roles: ['admin'], comingSoon: true },
    { href: '/dashboard/notifications', label: 'Notifications', icon: Bell, roles: ['admin', 'moderator', 'designer'] },
    { href: '/dashboard/profile', label: 'My Profile', icon: UserCircle, roles: ['admin', 'moderator', 'designer'] },
  ];

  return (
    <>
      <SidebarHeader>
        <h2 className="text-2xl font-headline text-primary group-data-[collapsible=icon]:hidden">CVEEEZ</h2>
        <h2 className="text-2xl font-headline text-primary hidden group-data-[collapsible=icon]:block">C</h2>
      </SidebarHeader>
      <SidebarContent>
        <SidebarMenu>
          {menuItems.filter(item => user && item.roles.includes(user.role)).map((item) => (
            <SidebarMenuItem key={item.href}>
                <Link href={item.comingSoon ? '#' : item.href} className="w-full">
                    <SidebarMenuButton
                        isActive={!item.comingSoon && pathname === item.href}
                        tooltip={{ children: item.label }}
                        disabled={item.comingSoon}
                    >
                        <item.icon />
                        <span>{item.label}{item.comingSoon && " (soon)"}</span>
                    </SidebarMenuButton>
                </Link>
            </SidebarMenuItem>
          ))}
        </SidebarMenu>
      </SidebarContent>
      <SidebarFooter>
      </SidebarFooter>
    </>
  );
};

export default SidebarNav;
