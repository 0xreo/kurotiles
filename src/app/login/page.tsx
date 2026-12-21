import { AuthRouteClient } from '@/components/AuthRouteClient';

export default async function LoginPage({
  searchParams,
}: {
  searchParams: Promise<{ handle?: string }>;
}) {
  const params = await searchParams;
  const prefillHandle = (params.handle || '').trim().toLowerCase();
  return <AuthRouteClient prefillHandle={prefillHandle} />;
}
