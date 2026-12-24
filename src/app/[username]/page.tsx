import { createHash } from 'node:crypto';
import type { Metadata } from 'next';
import { getProfileByUsername } from '@/lib/profile-server';
import { ProfileRouteClient } from '@/components/ProfileRouteClient';

export const revalidate = 300;

export async function generateMetadata({
  params,
}: {
  params: Promise<{ username: string }>;
}): Promise<Metadata> {
  const { username } = await params;
  const normalized = username.trim().toLowerCase();

  if (normalized === 'demo') {
    return {
      title: 'Ananya Sen (@demo)',
      description: 'Interactive Kurotiles visual grid demo profile.',
      openGraph: {
        title: 'Ananya Sen (@demo)',
        description: 'Interactive Kurotiles visual grid demo profile.',
        type: 'profile',
      },
      twitter: {
        card: 'summary_large_image',
        title: 'Ananya Sen (@demo)',
        description: 'Interactive Kurotiles visual grid demo profile.',
      },
    };
  }

  const profileDoc = await getProfileByUsername(normalized);
  if (!profileDoc) {
    const title = `@${normalized}`;
    const description = `Claim kurotiles.app/${normalized} on Kurotiles.`;
    return {
      title,
      description,
      openGraph: { title, description, type: 'website' },
      twitter: { card: 'summary_large_image', title, description },
    };
  }

  const title = profileDoc.profile.displayName || `@${profileDoc.profile.handle}`;
  const description =
    profileDoc.profile.bio.trim().slice(0, 160) ||
    `${title} (@${profileDoc.profile.handle}) on Kurotiles.`;
  const iconVersion = createHash('sha256')
    .update(`${profileDoc.profile.avatarUrl ?? ''}|${profileDoc.profile.displayName}`)
    .digest('hex')
    .slice(0, 8);
  const encodedUsername = encodeURIComponent(profileDoc.profile.handle);
  const circleIconUrl = `/api/profiles/${encodedUsername}/icon?v=${iconVersion}`;
  const appleIconUrl = `/api/profiles/${encodedUsername}/icon?shape=square&v=${iconVersion}`;

  return {
    title,
    description,
    icons: {
      icon: [{ url: circleIconUrl, type: 'image/png', sizes: '128x128' }],
      shortcut: [circleIconUrl],
      apple: [{ url: appleIconUrl, type: 'image/png', sizes: '180x180' }],
    },
    openGraph: {
      title,
      description,
      type: 'profile',
    },
    twitter: {
      card: 'summary_large_image',
      title,
      description,
    },
  };
}

export default async function UserProfilePage({
  params,
}: {
  params: Promise<{ username: string }>;
}) {
  const { username } = await params;
  const normalized = username.trim().toLowerCase();
  const isDemo = normalized === 'demo';
  const initialProfile = isDemo ? null : await getProfileByUsername(normalized);

  return (
    <ProfileRouteClient
      username={normalized}
      initialProfile={initialProfile}
      isDemo={isDemo}
    />
  );
}
