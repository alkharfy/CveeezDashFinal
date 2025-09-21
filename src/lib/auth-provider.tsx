
"use client";

import React, { createContext, useState, ReactNode, useMemo, useEffect } from 'react';
import { onAuthStateChanged, User as FirebaseUser } from 'firebase/auth';
import { doc, getDoc } from 'firebase/firestore';
import { auth, db, initializeAppCheckOnClient } from './firebase';
import type { User, UserRole } from './types';

export interface AuthContextType {
  user: User | null;
  firebaseUser: FirebaseUser | null;
  isLoading: boolean;
}

export const AuthContext = createContext<AuthContextType | undefined>(undefined);

export const AuthProvider = ({ children }: { children: ReactNode }) => {
  const [firebaseUser, setFirebaseUser] = useState<FirebaseUser | null>(null);
  const [user, setUser] = useState<User | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    initializeAppCheckOnClient();
  }, []);

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (fbUser) => {
      // setIsLoading(true); // This was causing the issue
      if (fbUser) {
        setFirebaseUser(fbUser);
        const idTokenResult = await fbUser.getIdTokenResult();
        const customClaimRole = idTokenResult.claims.role as UserRole | undefined;

        const userDocRef = doc(db, 'users', fbUser.uid);
        const userDocSnap = await getDoc(userDocRef);

        if (userDocSnap.exists()) {
          const firestoreUser = userDocSnap.data() as User;
          
          // Role resolution: Custom Claim > Firestore
          const resolvedRole = customClaimRole || firestoreUser.role;

          setUser({
            ...firestoreUser,
            uid: fbUser.uid,
            displayName: fbUser.displayName || firestoreUser.displayName,
            email: fbUser.email,
            photoURL: fbUser.photoURL || firestoreUser.photoURL,
            role: resolvedRole,
          });

        } else {
          // Handle case where user exists in Auth but not Firestore
          setUser(null); 
        }
      } else {
        setFirebaseUser(null);
        setUser(null);
      }
      setIsLoading(false);
    });

    return () => unsubscribe();
  }, []);
  
  const value = useMemo(() => ({ user, firebaseUser, isLoading }), [user, firebaseUser, isLoading]);

  return (
    <AuthContext.Provider value={value}>
      {children}
    </AuthContext.Provider>
  );
};
