import { Suspense } from 'react';
import type { Metadata } from 'next';
import { AuthRouteClient } from '@/components/AuthRouteClient';

export const metadata: Metadata = {
  title: 'Sign in',
  description: 'Sign in to Kurotiles to claim your handle and build your visual grid.',
};

export default function LoginPage() {
  return (
    <Suspense fallback={<div className="min-h-screen w-full bg-[#FAFAFB] dark:bg-[#09090B]" />}>
      <AuthRouteClient />
    </Suspense>
  );
}
