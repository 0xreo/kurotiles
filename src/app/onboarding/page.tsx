import { OnboardingRouteClient } from '@/components/OnboardingRouteClient';

export default async function OnboardingPage({
  searchParams,
}: {
  searchParams: Promise<{ handle?: string; template?: string }>;
}) {
  const params = await searchParams;
  const prefillHandle = (params.handle || '').trim().toLowerCase();
  const prefillTemplate = (params.template || '').trim().toLowerCase();
  return (
    <OnboardingRouteClient
      prefillHandle={prefillHandle}
      prefillTemplate={prefillTemplate}
    />
  );
}
