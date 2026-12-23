'use client';

import { useRouter } from 'next/navigation';
import { DEMO_HANDLE } from '@/services/profileService';
import { useAppSession } from './AppSessionProvider';
import { AuthPage } from './AuthPage';

export function AuthRouteClient({
  prefillHandle = '',
  nextUrl = '',
}: {
  prefillHandle?: string;
  nextUrl?: string;
}) {
  const router = useRouter();
  const { authLoaded, handleSignIn } = useAppSession();

  if (!authLoaded) {
    return (
      <div className="min-h-screen bg-white flex items-center justify-center">
        <div className="w-6 h-6 rounded-full border-2 border-zinc-200 border-t-zinc-900 animate-spin" />
      </div>
    );
  }

  return (
    <AuthPage
      onSignIn={(provider) => handleSignIn(provider, prefillHandle, nextUrl)}
      onBackHome={() => router.push('/')}
      onOpenDemo={() => router.push(`/${DEMO_HANDLE}`)}
    />
  );
}
