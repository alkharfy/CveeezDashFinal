"use client";

import { useRouter } from 'next/navigation';
import { useAuth } from '@/hooks/use-auth';
import { mockUsers } from '@/lib/mock-data';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { User, Shield, Brush } from 'lucide-react';
import { useEffect } from 'react';

export default function LoginPage() {
  const { login, user } = useAuth();
  const router = useRouter();

  useEffect(() => {
    if (user) {
      router.push('/dashboard');
    }
  }, [user, router]);

  const handleLogin = (role: 'admin' | 'moderator' | 'designer') => {
    const userToLogin = mockUsers.find(u => u.role === role);
    if (userToLogin) {
      login(userToLogin);
      router.push('/dashboard');
    }
  };

  return (
    <div className="flex items-center justify-center min-h-screen bg-background">
      <Card className="w-full max-w-md mx-4">
        <CardHeader className="text-center">
          <h1 className="text-3xl font-headline text-primary">CVEEEZ Dash</h1>
          <CardDescription>Select a role to sign in</CardDescription>
        </CardHeader>
        <CardContent>
          <div className="space-y-4">
            <Button
              onClick={() => handleLogin('admin')}
              className="w-full"
              size="lg"
            >
              <Shield className="mr-2 h-5 w-5" />
              Sign in as Admin
            </Button>
            <Button
              onClick={() => handleLogin('moderator')}
              className="w-full"
              size="lg"
              variant="secondary"
            >
              <User className="mr-2 h-5 w-5" />
              Sign in as Moderator
            </Button>
            <Button
              onClick={() => handleLogin('designer')}
              className="w-full"
              size="lg"
              variant="outline"
            >
              <Brush className="mr-2 h-5 w-5" />
              Sign in as Designer
            </Button>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
