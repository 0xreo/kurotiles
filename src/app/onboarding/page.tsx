import { OnboardingRouteClient } from '@/components/OnboardingRouteClient';

export default async function OnboardingPage({
  searchParams,
}: {
  searchParams: Promise<{ handle?: string }>;
}) {
  const params = await searchParams;
  const prefillHandle = (params.handle || '').trim().toLowerCase();
  return <OnboardingRouteClient prefillHandle={prefillHandle} />;
}
