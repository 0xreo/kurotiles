import { cache } from 'react';
import { eq } from 'drizzle-orm';
import { db } from '@/db';
import { profiles } from '@/db/schema';
import { usernameSchema } from '@/lib/schemas';
import { ProfileDocument } from '@/types/kurotiles';

export const getProfileByUsername = cache(
  async (username: string): Promise<ProfileDocument | null> => {
    const normalized = username.trim().toLowerCase();
    const parsed = usernameSchema.safeParse(normalized);
    if (!parsed.success) {
      return null;
    }

    const rows = await db
      .select({
        userId: profiles.userId,
        username: profiles.username,
        displayName: profiles.displayName,
        bio: profiles.bio,
        avatarUrl: profiles.avatarUrl,
        tiles: profiles.tiles,
        theme: profiles.theme,
        updatedAt: profiles.updatedAt,
      })
      .from(profiles)
      .where(eq(profiles.username, parsed.data))
      .limit(1);

    const row = rows[0];
    if (!row) {
      return null;
    }

    return {
      profile: {
        handle: row.username,
        displayName: row.displayName,
        bio: row.bio,
        avatarUrl: row.avatarUrl ?? '',
        ownerId: row.userId,
        updatedAt: row.updatedAt.toISOString(),
      },
      tiles: row.tiles,
      theme: row.theme === 'dark' ? 'dark' : 'light',
    };
  }
);
