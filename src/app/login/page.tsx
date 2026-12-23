import { AuthRouteClient } from '@/components/AuthRouteClient';

export default async function LoginPage({
  searchParams,
}: {
  searchParams: Promise<{ handle?: string; next?: string }>;
}) {
  const params = await searchParams;
  const prefillHandle = (params.handle || '').trim().toLowerCase();
  const rawNext = (params.next || '').trim();
  const nextUrl = rawNext.startsWith('/') && !rawNext.startsWith('//') ? rawNext : '';
  return <AuthRouteClient prefillHandle={prefillHandle} nextUrl={nextUrl} />;
}
