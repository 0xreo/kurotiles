'use client';

import { useEffect } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import { normalizeHandle } from '@/lib/validation';
import { useAppSession } from './AppSessionProvider';
import { AuthPage } from './AuthPage';

export function AuthRouteClient() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { currentUser, authLoaded, profileLoaded, handleSignIn } = useAppSession();

  const rawHandle = searchParams.get('handle') ?? '';
  const prefillHandle = rawHandle ? normalizeHandle(rawHandle) : '';
  const rawNext = (searchParams.get('next') ?? '').trim();
  const nextUrl = rawNext.startsWith('/') && !rawNext.startsWith('//') ? rawNext : '';

  useEffect(() => {
    if (!authLoaded || !profileLoaded || !currentUser) {
      return;
    }
    if (nextUrl) {
      router.replace(nextUrl);
      return;
    }
    if (currentUser.handle) {
      router.replace(`/${encodeURIComponent(currentUser.handle)}`);
      return;
    }
    router.replace(
      prefillHandle
        ? `/onboarding?handle=${encodeURIComponent(prefillHandle)}`
        : '/onboarding'
    );
  }, [authLoaded, profileLoaded, currentUser, nextUrl, prefillHandle, router]);

  return (
    <AuthPage
      onSignIn={(provider) => handleSignIn(provider, prefillHandle, nextUrl)}
    />
  );
}
