'use client';

import { useEffect, useState } from 'react';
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
  const { currentUser, handleClaimFromNotFound } = useAppSession();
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
      <div className="min-h-screen bg-white dark:bg-[#09090B] flex items-center justify-center">
        <div className="w-6 h-6 rounded-full border-2 border-zinc-200 border-t-zinc-900 dark:border-zinc-800 dark:border-t-zinc-100 animate-spin" />
      </div>
    );
  }

  if (!activeProfile) {
    return (
      <NotFoundPage
        username={normalizedUsername}
        onClaim={handleClaimFromNotFound}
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
    />
  );
}
