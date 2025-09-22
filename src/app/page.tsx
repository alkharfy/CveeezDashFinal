
'use client';

import { useAuth } from '@/hooks/use-auth';
import { useRouter } from 'next/navigation';

export default function Home() {
  const { user, isLoading } = useAuth();
  const router = useRouter();

  if (isLoading) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <p>Loading...</p>
      </div>
    );
  }

  if (user) {
    router.replace('/dashboard');
  } else {
    router.replace('/login');
  }

  return (
     <div className="flex items-center justify-center min-h-screen">
        <p>Redirecting...</p>
      </div>
  );
}
