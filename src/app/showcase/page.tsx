import type { Metadata } from 'next';
import { desc, eq } from 'drizzle-orm';
import { db } from '@/db';
import { profiles } from '@/db/schema';
import { ShowcaseClient, ShowcaseProfileItem } from '@/components/ShowcaseClient';

export const revalidate = 300;

export const metadata: Metadata = {
  title: 'Showcase',
  description:
    'Get inspired by the Best pages built by engineers, designers, founders, creators, and writers.',
};

export default async function ShowcasePage() {
  const rows = await db
    .select({
      username: profiles.username,
      displayName: profiles.displayName,
      bio: profiles.bio,
      avatarUrl: profiles.avatarUrl,
      tiles: profiles.tiles,
      theme: profiles.theme,
      showcaseCategory: profiles.showcaseCategory,
      showcaseTagline: profiles.showcaseTagline,
    })
    .from(profiles)
    .where(eq(profiles.showcaseStatus, 'approved'))
    .orderBy(desc(profiles.showcaseFeaturedAt))
    .limit(60);

  const items: ShowcaseProfileItem[] = rows.map((row) => ({
    username: row.username,
    displayName: row.displayName,
    bio: row.bio,
    avatarUrl: row.avatarUrl ?? '',
    tiles: row.tiles,
    theme: row.theme === 'dark' ? 'dark' : 'light',
    showcaseCategory: row.showcaseCategory ?? null,
    showcaseTagline: row.showcaseTagline ?? null,
  }));

  return <ShowcaseClient profiles={items} />;
}
