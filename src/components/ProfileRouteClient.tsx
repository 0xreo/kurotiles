'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { ProfileDocument } from '@/types/kurotiles';
import { DEMO_HANDLE, getProfileByUsername } from '@/services/profileService';
import { useAppSession } from './AppSessionProvider';
import { ProfileView } from './ProfileView';
import { NotFoundPage } from './NotFoundPage';

export function ProfileRouteClient({ username }: { username: string }) {
  const router = useRouter();
  const { currentUser, authLoaded, handleClaimFromNotFound, handleSignOut } = useAppSession();
  const [activeProfile, setActiveProfile] = useState<ProfileDocument | null>(null);
  const [profileLoading, setProfileLoading] = useState(true);

  const normalizedUsername = username.toLowerCase();

  useEffect(() => {
    let active = true;
    setProfileLoading(true);
    void getProfileByUsername(normalizedUsername).then((doc) => {
      if (active) {
        setActiveProfile(doc);
        setProfileLoading(false);
      }
    });
    return () => {
      active = false;
    };
  }, [normalizedUsername]);

  if (!authLoaded || profileLoading) {
    return (
      <div className="min-h-screen bg-white flex items-center justify-center">
        <div className="w-6 h-6 rounded-full border-2 border-zinc-200 border-t-zinc-900 animate-spin" />
      </div>
    );
  }

  if (!activeProfile) {
    return (
      <NotFoundPage
        username={normalizedUsername}
        onClaim={handleClaimFromNotFound}
        onBackHome={() => router.push('/')}
        onOpenDemo={() => router.push(`/${DEMO_HANDLE}`)}
      />
    );
  }

  return (
    <ProfileView
      initialDocument={activeProfile}
      currentUser={currentUser}
      canEdit={
        activeProfile.profile.handle === DEMO_HANDLE ||
        Boolean(currentUser && activeProfile.profile.ownerId === currentUser.id)
      }
      onDocumentChange={setActiveProfile}
      onGoHome={() => router.push('/')}
      onOpenDemo={() => router.push(`/${DEMO_HANDLE}`)}
      onOpenLogin={() => router.push('/login')}
      onOpenClaim={() => router.push('/onboarding')}
      onOpenMyPage={(handle) => router.push(`/${handle}`)}
      onSignOut={handleSignOut}
    />
  );
}
