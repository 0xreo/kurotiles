'use client';

import { useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { useAppSession } from './AppSessionProvider';
import { AuthPage } from './AuthPage';
import { OnboardingWizard } from './OnboardingWizard';

export function OnboardingRouteClient({
  prefillHandle = '',
  prefillTemplate = '',
}: {
  prefillHandle?: string;
  prefillTemplate?: string;
}) {
  const router = useRouter();
  const {
    currentUser,
    authLoaded,
    profileLoaded,
    resolvePrefillHandle,
    handleSignIn,
    handleCompleteOnboarding,
    handleSignOut,
  } = useAppSession();

  useEffect(() => {
    if (authLoaded && profileLoaded && currentUser?.handle) {
      router.replace(`/${currentUser.handle}`);
    }
  }, [authLoaded, profileLoaded, currentUser?.handle, router]);

  if (!authLoaded || (currentUser && (!profileLoaded || currentUser.handle))) {
    return (
      <div className="min-h-screen bg-white dark:bg-[#09090B] flex items-center justify-center">
        <div className="w-6 h-6 rounded-full border-2 border-zinc-200 border-t-zinc-900 dark:border-zinc-800 dark:border-t-zinc-100 animate-spin" />
      </div>
    );
  }

  if (!currentUser) {
    return (
      <AuthPage onSignIn={(provider) => handleSignIn(provider, prefillHandle)} />
    );
  }

  return (
    <OnboardingWizard
      currentUser={currentUser}
      prefillHandle={resolvePrefillHandle(prefillHandle)}
      prefillTemplate={prefillTemplate}
      onComplete={handleCompleteOnboarding}
      onSignOut={handleSignOut}
      onBackHome={() => {
        window.dispatchEvent(new Event('kurotiles:nav-start'));
        router.push('/');
      }}
    />
  );
}
