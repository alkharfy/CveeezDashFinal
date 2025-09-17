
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
  Users,
  HardDrive,
  FileText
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
    { href: '/dashboard/create-task', label: 'Create Task', icon: PlusCircle, roles: ['admin', 'moderator'], mobileOnly: true },
    { href: '/dashboard/my-tasks', label: 'My Tasks', icon: CheckSquare, roles: ['moderator', 'designer'] },
    { href: '/dashboard/tasks', label: 'All Tasks', icon: ListTodo, roles: ['admin'] },
    { href: '/dashboard/notifications', label: 'Notifications', icon: Bell, roles: ['admin', 'moderator', 'designer'] },
    { href: '/dashboard/profile', label: 'My Profile', icon: UserCircle, roles: ['admin', 'moderator', 'designer'] },
  ];
  
  const adminMenuItems = [
     { href: '/dashboard/users', label: 'Users & Roles', icon: Users, roles: ['admin'], comingSoon: true },
     { href: '/dashboard/diagnostics', label: 'Diagnostics', icon: HardDrive, roles: ['admin'], comingSoon: true },
     { href: '/dashboard/audit', label: 'Audit Logs', icon: FileText, roles: ['admin'], comingSoon: true },
  ];

  return (
    <>
      <SidebarHeader>
        <h2 className="text-2xl font-bold text-foreground group-data-[collapsible=icon]:hidden">CVEEEZ</h2>
        <h2 className="text-2xl font-bold text-foreground hidden group-data-[collapsible=icon]:block">C</h2>
      </SidebarHeader>
      <SidebarContent>
        <SidebarMenu>
          {menuItems.filter(item => user && item.roles.includes(user.role)).map((item) => (
            <SidebarMenuItem key={item.href} className={item.mobileOnly ? 'md:hidden' : ''}>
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
           {user?.role === 'admin' && adminMenuItems.length > 0 && (
             <>
                <SidebarMenuItem>
                    <div className="h-4" />
                </SidebarMenuItem>
                {adminMenuItems.map((item) => (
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
             </>
           )}
        </SidebarMenu>
      </SidebarContent>
      <SidebarFooter>
      </SidebarFooter>
    </>
  );
};

export default SidebarNav;
