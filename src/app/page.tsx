
"use client";

import { useAuth } from '@/hooks/use-auth';
import { redirect } from 'next/navigation';

export default function Home() {
  const { user, isLoading } = useAuth();

  if (isLoading) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <p>Loading...</p>
      </div>
    );
  }

  if (user) {
    redirect('/dashboard');
  } else {
    redirect('/login');
  }

  // This part will likely not be rendered due to redirects, 
  // but it's good practice to have a fallback.
  return (
    <div className="flex items-center justify-center min-h-screen">
      <p>Loading...</p>
    </div>
  );
}
