'use client';

import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { useRouter } from 'next/navigation';
import { MotionConfig } from 'framer-motion';
import { AuthProvider, AuthUser } from '@/types/kurotiles';
import { authClient } from '@/lib/auth-client';
import { createProfile, CreateProfileSeed, getMyProfile } from '@/services/profileService';
import { clearPendingHandle, readPendingHandle, savePendingHandle } from '@/lib/router';

interface AppSessionContextValue {
  currentUser: AuthUser | null;
  authLoaded: boolean;
  profileLoaded: boolean;
  resolvePrefillHandle: (routeHandle?: string) => string;
  handleSignIn: (provider: AuthProvider, routeHandle?: string, nextUrl?: string) => Promise<void>;
  handleSignOut: () => Promise<void>;
  handleCompleteOnboarding: (handle: string, seed?: CreateProfileSeed) => Promise<void>;
  handleClaimWithHandle: (handle: string) => void;
  handleClaimFromNotFound: (username: string) => void;
}

const AppSessionContext = createContext<AppSessionContextValue | null>(null);

export function AppSessionProvider({ children }: { children: React.ReactNode }) {
  const router = useRouter();
  const { data: sessionData, isPending } = authClient.useSession();
  const [pendingHandle, setPendingHandle] = useState<string>('');
  const [claimedHandle, setClaimedHandle] = useState<string | undefined>(undefined);
  const [profileLoaded, setProfileLoaded] = useState(false);

  useEffect(() => {
    setPendingHandle(readPendingHandle());
  }, []);

  const sessionUser = sessionData?.user;

  useEffect(() => {
    if (isPending) {
      return;
    }
    if (!sessionUser?.id) {
      setClaimedHandle(undefined);
      setProfileLoaded(true);
      return;
    }
    let active = true;
    setProfileLoaded(false);
    void getMyProfile()
      .then((profile) => {
        if (active) {
          setClaimedHandle(profile?.profile.handle);
          setProfileLoaded(true);
        }
      })
      .catch(() => {
        if (active) {
          setProfileLoaded(true);
        }
      });
    return () => {
      active = false;
    };
  }, [isPending, sessionUser?.id]);

  const currentUser = useMemo<AuthUser | null>(() => {
    if (!sessionUser) {
      return null;
    }
    return {
      id: sessionUser.id,
      email: sessionUser.email,
      name: sessionUser.name,
      image: sessionUser.image,
      handle: claimedHandle,
    };
  }, [sessionUser, claimedHandle]);

  const resolvePrefillHandle = useCallback(
    (routeHandle: string = ''): string => {
      return routeHandle || pendingHandle || readPendingHandle();
    },
    [pendingHandle]
  );

  const handleSignIn = useCallback(
    async (provider: AuthProvider, routeHandle: string = '', nextUrl: string = '') => {
      const safeNext =
        nextUrl.startsWith('/') && !nextUrl.startsWith('//') ? nextUrl : '';
      const resolvedHandle = resolvePrefillHandle(routeHandle);
      const callbackURL =
        safeNext ||
        (resolvedHandle
          ? `/onboarding?handle=${encodeURIComponent(resolvedHandle)}`
          : '/onboarding');
      const result = await authClient.signIn.social({
        provider,
        callbackURL,
      });
      if (result.error) {
        throw new Error(result.error.message || 'Unable to sign in.');
      }
    },
    [resolvePrefillHandle]
  );

  const handleSignOut = useCallback(async () => {
    window.dispatchEvent(new Event('kurotiles:nav-start'));
    await authClient.signOut();
    clearPendingHandle();
    setPendingHandle('');
    setClaimedHandle(undefined);
    router.push('/');
  }, [router]);

  const handleCompleteOnboarding = useCallback(
    async (handle: string, seed?: CreateProfileSeed) => {
      if (!currentUser) {
        savePendingHandle(handle);
        setPendingHandle(handle);
        window.dispatchEvent(new Event('kurotiles:nav-start'));
        router.push(`/login${handle ? `?handle=${encodeURIComponent(handle)}` : ''}`);
        return;
      }
      const created = await createProfile(handle, seed);
      setClaimedHandle(created.profile.handle);
      clearPendingHandle();
      setPendingHandle('');
      window.dispatchEvent(new Event('kurotiles:nav-start'));
      router.push(`/${created.profile.handle}`);
    },
    [currentUser, router]
  );

  const handleClaimWithHandle = useCallback(
    (handle: string) => {
      savePendingHandle(handle);
      setPendingHandle(handle);
      window.dispatchEvent(new Event('kurotiles:nav-start'));
      const query = handle ? `?handle=${encodeURIComponent(handle)}` : '';
      if (currentUser) {
        router.push(`/onboarding${query}`);
        return;
      }
      router.push(`/login${query}`);
    },
    [currentUser, router]
  );

  const handleClaimFromNotFound = useCallback(
    (username: string) => {
      savePendingHandle(username);
      setPendingHandle(username);
      window.dispatchEvent(new Event('kurotiles:nav-start'));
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
        authLoaded: !isPending,
        profileLoaded,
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
