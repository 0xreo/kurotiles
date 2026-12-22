'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { ProfileDocument } from '@/types/kurotiles';
import { DEMO_HANDLE, getProfileByUsername } from '@/services/profileService';
import { useAppSession } from './AppSessionProvider';
import { ProfileView } from './ProfileView';
import { NotFoundPage } from './NotFoundPage';

interface ProfileRouteClientProps {
  username: string;
  initialProfile: ProfileDocument | null;
  isDemo: boolean;
}

export function ProfileRouteClient({
  username,
  initialProfile,
  isDemo,
}: ProfileRouteClientProps) {
  const router = useRouter();
  const { currentUser, handleClaimFromNotFound, handleSignOut } = useAppSession();
  const [activeProfile, setActiveProfile] = useState<ProfileDocument | null>(initialProfile);
  const [demoLoading, setDemoLoading] = useState(isDemo);

  const normalizedUsername = username.toLowerCase();

  useEffect(() => {
    if (!isDemo) {
      setActiveProfile(initialProfile);
      setDemoLoading(false);
      return;
    }
    let active = true;
    setDemoLoading(true);
    void getProfileByUsername(DEMO_HANDLE).then((doc) => {
      if (active) {
        setActiveProfile(doc);
        setDemoLoading(false);
      }
    });
    return () => {
      active = false;
    };
  }, [isDemo, initialProfile]);

  if (demoLoading) {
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
        isDemo || Boolean(currentUser && activeProfile.profile.ownerId === currentUser.id)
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
