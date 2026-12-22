import { NextRequest, NextResponse } from 'next/server';
import { revalidatePath } from 'next/cache';
import { headers } from 'next/headers';
import { eq } from 'drizzle-orm';
import { auth } from '@/lib/auth';
import { db } from '@/db';
import { profiles } from '@/db/schema';
import { updateProfileInputSchema } from '@/lib/schemas';
import { utapi } from '@/lib/utapi';
import { Tile } from '@/types/kurotiles';

function extractUploadThingKeys(avatarUrl: string | null | undefined, tiles: Tile[]): Set<string> {
  const urls: string[] = [];
  if (avatarUrl) {
    urls.push(avatarUrl);
  }
  for (const tile of tiles) {
    if (tile.content.imageUrl) {
      urls.push(tile.content.imageUrl);
    }
    if (tile.content.coverImageUrl) {
      urls.push(tile.content.coverImageUrl);
    }
    if (tile.content.previewImage) {
      urls.push(tile.content.previewImage);
    }
    if (tile.content.previewImages) {
      for (const img of tile.content.previewImages) {
        urls.push(img);
      }
    }
  }

  const keys = new Set<string>();
  for (const raw of urls) {
    try {
      const parsed = new URL(raw);
      const isUploadThingHost =
        parsed.hostname.endsWith('.ufs.sh') ||
        parsed.hostname === 'utfs.io' ||
        parsed.hostname.endsWith('.utfs.io');
      if (!isUploadThingHost) {
        continue;
      }
      const markerIndex = parsed.pathname.indexOf('/f/');
      if (markerIndex === -1) {
        continue;
      }
      const key = parsed.pathname.slice(markerIndex + 3).split('/')[0];
      if (key) {
        keys.add(key);
      }
    } catch {
      continue;
    }
  }
  return keys;
}

export async function GET(
  _request: NextRequest,
  context: { params: Promise<{ username: string }> }
) {
  const { username } = await context.params;
  const normalized = username.trim().toLowerCase();

  const rows = await db
    .select({
      id: profiles.id,
      userId: profiles.userId,
      username: profiles.username,
      displayName: profiles.displayName,
      bio: profiles.bio,
      avatarUrl: profiles.avatarUrl,
      tiles: profiles.tiles,
    })
    .from(profiles)
    .where(eq(profiles.username, normalized))
    .limit(1);

  if (rows.length === 0) {
    return NextResponse.json({ error: 'Profile not found.' }, { status: 404 });
  }

  return NextResponse.json(rows[0]);
}

export async function PATCH(
  request: NextRequest,
  context: { params: Promise<{ username: string }> }
) {
  const session = await auth.api.getSession({ headers: await headers() });
  if (!session?.user) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  const { username } = await context.params;
  const normalized = username.trim().toLowerCase();

  const existingRows = await db
    .select({
      id: profiles.id,
      userId: profiles.userId,
      username: profiles.username,
      displayName: profiles.displayName,
      bio: profiles.bio,
      avatarUrl: profiles.avatarUrl,
      tiles: profiles.tiles,
    })
    .from(profiles)
    .where(eq(profiles.username, normalized))
    .limit(1);

  if (existingRows.length === 0) {
    return NextResponse.json({ error: 'Profile not found.' }, { status: 404 });
  }

  const existing = existingRows[0];
  if (existing.userId !== session.user.id) {
    return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: 'Invalid JSON body.' }, { status: 400 });
  }

  const parsed = updateProfileInputSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message ?? 'Invalid profile update.' },
      { status: 400 }
    );
  }

  const nextDisplayName = parsed.data.displayName ?? existing.displayName;
  const nextBio = parsed.data.bio ?? existing.bio;
  const nextAvatarUrl =
    parsed.data.avatarUrl !== undefined ? parsed.data.avatarUrl : existing.avatarUrl;
  const nextTiles = parsed.data.tiles ?? existing.tiles;

  const previousKeys = extractUploadThingKeys(existing.avatarUrl, existing.tiles);
  const nextKeys = extractUploadThingKeys(nextAvatarUrl, nextTiles);
  const removedKeys: string[] = [];
  for (const key of previousKeys) {
    if (!nextKeys.has(key)) {
      removedKeys.push(key);
    }
  }

  if (removedKeys.length > 0) {
    try {
      await utapi.deleteFiles(removedKeys);
    } catch {
      void 0;
    }
  }

  const [updated] = await db
    .update(profiles)
    .set({
      displayName: nextDisplayName,
      bio: nextBio,
      avatarUrl: nextAvatarUrl,
      tiles: nextTiles,
      updatedAt: new Date(),
    })
    .where(eq(profiles.id, existing.id))
    .returning({
      id: profiles.id,
      userId: profiles.userId,
      username: profiles.username,
      displayName: profiles.displayName,
      bio: profiles.bio,
      avatarUrl: profiles.avatarUrl,
      tiles: profiles.tiles,
    });

  revalidatePath(`/${normalized}`);
  revalidatePath(`/${normalized}/opengraph-image`);

  return NextResponse.json(updated);
}
