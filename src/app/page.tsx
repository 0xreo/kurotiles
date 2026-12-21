'use client';

import { useRouter } from 'next/navigation';
import { DEMO_HANDLE } from '@/services/profileService';
import { useAppSession } from '@/components/AppSessionProvider';
import { LandingPage } from '@/components/LandingPage';

export default function HomePage() {
  const router = useRouter();
  const { currentUser, authLoaded, handleClaimWithHandle } = useAppSession();

  if (!authLoaded) {
    return (
      <div className="min-h-screen bg-white flex items-center justify-center">
        <div className="w-6 h-6 rounded-full border-2 border-zinc-200 border-t-zinc-900 animate-spin" />
      </div>
    );
  }

  return (
    <LandingPage
      currentUser={currentUser}
      onClaimWithHandle={handleClaimWithHandle}
      onOpenLogin={() => router.push('/login')}
      onOpenDemo={() => router.push(`/${DEMO_HANDLE}`)}
      onOpenMyPage={(handle) => router.push(`/${handle}`)}
    />
  );
}
