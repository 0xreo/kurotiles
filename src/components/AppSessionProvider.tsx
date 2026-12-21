'use client';

import { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { MotionConfig } from 'framer-motion';
import { AuthProvider, AuthUser } from '@/types/kurotiles';
import { getCurrentUser, signIn, signOut, updateCurrentUserHandle } from '@/services/authService';
import { createProfile, CreateProfileSeed } from '@/services/profileService';
import { clearPendingHandle, readPendingHandle, savePendingHandle } from '@/lib/router';

interface AppSessionContextValue {
  currentUser: AuthUser | null;
  authLoaded: boolean;
  resolvePrefillHandle: (routeHandle?: string) => string;
  handleSignIn: (provider: AuthProvider, email?: string, routeHandle?: string) => Promise<AuthUser>;
  handleSignOut: () => Promise<void>;
  handleCompleteOnboarding: (handle: string, seed?: CreateProfileSeed) => Promise<void>;
  handleClaimWithHandle: (handle: string) => void;
  handleClaimFromNotFound: (username: string) => void;
}

const AppSessionContext = createContext<AppSessionContextValue | null>(null);

export function AppSessionProvider({ children }: { children: React.ReactNode }) {
  const router = useRouter();
  const [pendingHandle, setPendingHandle] = useState<string>('');
  const [currentUser, setCurrentUser] = useState<AuthUser | null>(null);
  const [authLoaded, setAuthLoaded] = useState(false);

  useEffect(() => {
    setPendingHandle(readPendingHandle());
    let active = true;
    void getCurrentUser().then((user) => {
      if (active) {
        setCurrentUser(user);
        setAuthLoaded(true);
      }
    });
    return () => {
      active = false;
    };
  }, []);

  const resolvePrefillHandle = useCallback(
    (routeHandle: string = ''): string => {
      return routeHandle || pendingHandle || readPendingHandle();
    },
    [pendingHandle]
  );

  const handleSignIn = useCallback(
    async (provider: AuthProvider, email?: string, routeHandle: string = '') => {
      const user = await signIn(provider, email);
      setCurrentUser(user);
      const resolvedHandle = resolvePrefillHandle(routeHandle);
      const query = resolvedHandle ? `?handle=${encodeURIComponent(resolvedHandle)}` : '';
      router.push(`/onboarding${query}`);
      return user;
    },
    [resolvePrefillHandle, router]
  );

  const handleSignOut = useCallback(async () => {
    await signOut();
    clearPendingHandle();
    setPendingHandle('');
    setCurrentUser(null);
    router.push('/');
  }, [router]);

  const handleCompleteOnboarding = useCallback(
    async (handle: string, seed?: CreateProfileSeed) => {
      if (!currentUser) {
        savePendingHandle(handle);
        setPendingHandle(handle);
        router.push(`/login${handle ? `?handle=${encodeURIComponent(handle)}` : ''}`);
        return;
      }
      const created = await createProfile(handle, currentUser.id, seed);
      const updatedUser = await updateCurrentUserHandle(handle);
      if (updatedUser) {
        setCurrentUser(updatedUser);
      }
      clearPendingHandle();
      setPendingHandle('');
      router.push(`/${created.profile.handle}`);
    },
    [currentUser, router]
  );

  const handleClaimWithHandle = useCallback(
    (handle: string) => {
      savePendingHandle(handle);
      setPendingHandle(handle);
      const query = handle ? `?handle=${encodeURIComponent(handle)}` : '';
      router.push(`/login${query}`);
    },
    [router]
  );

  const handleClaimFromNotFound = useCallback(
    (username: string) => {
      savePendingHandle(username);
      setPendingHandle(username);
      const query = `?handle=${encodeURIComponent(username)}`;
      if (!currentUser) {
        router.push(`/login${query}`);
        return;
      }
      router.push(`/onboarding${query}`);
    },
    [currentUser, router]
  );

  return (
    <AppSessionContext.Provider
      value={{
        currentUser,
        authLoaded,
        resolvePrefillHandle,
        handleSignIn,
        handleSignOut,
        handleCompleteOnboarding,
        handleClaimWithHandle,
        handleClaimFromNotFound,
      }}
    >
      <MotionConfig reducedMotion="user">{children}</MotionConfig>
    </AppSessionContext.Provider>
  );
}

export function useAppSession(): AppSessionContextValue {
  const ctx = useContext(AppSessionContext);
  if (!ctx) {
    throw new Error('useAppSession must be used inside AppSessionProvider');
  }
  return ctx;
}
