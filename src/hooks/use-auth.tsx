
"use client";

import { useContext } from 'react';
import { AuthContext, AuthContextType } from '@/lib/auth-provider';
import { auth } from '@/lib/firebase';
import { signOut } from 'firebase/auth';

interface UseAuth extends AuthContextType {
    logout: () => Promise<void>;
}

export const useAuth = (): UseAuth => {
  const context = useContext(AuthContext);
  if (context === undefined) {
    throw new Error('useAuth must be used within an AuthProvider');
  }

  const logout = async () => {
    await signOut(auth);
  }

  return { ...context, logout };
};
