import { NextRequest, NextResponse } from 'next/server';
import { revalidatePath } from 'next/cache';
import { headers } from 'next/headers';
import { and, eq, inArray, ne, or, sql } from 'drizzle-orm';
import { auth } from '@/lib/auth';
import { db } from '@/db';
import { mediaAssets, profiles } from '@/db/schema';
import { updateProfileInputSchema, usernameSchema } from '@/lib/schemas';
import { extractUploadThingKeys } from '@/lib/uploadthing-assets';
import { utapi } from '@/lib/utapi';

const ABANDONED_UPLOAD_AGE_MS = 10 * 60 * 1000;

export async function GET(
  _request: NextRequest,
  context: { params: Promise<{ username: string }> }
) {
  const { username } = await context.params;
  const parsedUsername = usernameSchema.safeParse(username);
  if (!parsedUsername.success) {
    return NextResponse.json({ error: 'Profile not found.' }, { status: 404 });
  }

  const rows = await db
    .select({
      id: profiles.id,
      userId: profiles.userId,
      username: profiles.username,
      displayName: profiles.displayName,
      bio: profiles.bio,
      avatarUrl: profiles.avatarUrl,
      tiles: profiles.tiles,
      theme: profiles.theme,
    })
    .from(profiles)
    .where(eq(profiles.username, parsedUsername.data))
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
  const parsedUsername = usernameSchema.safeParse(username);
  if (!parsedUsername.success) {
    return NextResponse.json({ error: 'Profile not found.' }, { status: 404 });
  }

  const normalized = parsedUsername.data;

  const existingRows = await db
    .select({
      id: profiles.id,
      userId: profiles.userId,
      username: profiles.username,
      displayName: profiles.displayName,
      bio: profiles.bio,
      avatarUrl: profiles.avatarUrl,
      tiles: profiles.tiles,
      theme: profiles.theme,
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
  const nextTheme = parsed.data.theme ?? existing.theme;

  const previousKeys = extractUploadThingKeys(existing.avatarUrl, existing.tiles);
  const nextKeys = extractUploadThingKeys(nextAvatarUrl, nextTiles);
  const removedKeys = Array.from(previousKeys).filter((key) => !nextKeys.has(key));

  const [updated] = await db
    .update(profiles)
    .set({
      displayName: nextDisplayName,
      bio: nextBio,
      avatarUrl: nextAvatarUrl,
      tiles: nextTiles,
      theme: nextTheme,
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
      theme: profiles.theme,
      showcaseStatus: profiles.showcaseStatus,
      showcaseCategory: profiles.showcaseCategory,
      showcaseTagline: profiles.showcaseTagline,
    });

  try {
    const ownedAssets = await db
      .select({
        fileKey: mediaAssets.fileKey,
        createdAt: mediaAssets.createdAt,
      })
      .from(mediaAssets)
      .where(eq(mediaAssets.userId, session.user.id));

    const removedSet = new Set(removedKeys);
    const orphanCutoff = new Date(Date.now() - ABANDONED_UPLOAD_AGE_MS);
    const candidateKeys: string[] = [];

    for (const asset of ownedAssets) {
      if (nextKeys.has(asset.fileKey)) {
        continue;
      }
      if (removedSet.has(asset.fileKey) || asset.createdAt < orphanCutoff) {
        candidateKeys.push(asset.fileKey);
      }
    }

    if (candidateKeys.length > 0) {
      const refConditions = candidateKeys.map((key) =>
        or(
          sql`strpos(coalesce(${profiles.avatarUrl}, ''), ${key}) > 0`,
          sql`strpos(${profiles.tiles}::text, ${key}) > 0`
        )
      );

      const otherProfiles = await db
        .select({
          avatarUrl: profiles.avatarUrl,
          tiles: profiles.tiles,
        })
        .from(profiles)
        .where(and(ne(profiles.userId, session.user.id), or(...refConditions)));

      const serializedOthers = otherProfiles.map((row) => ({
        avatarUrl: row.avatarUrl ?? '',
        tilesText: JSON.stringify(row.tiles),
      }));

      const keysToDelete = candidateKeys.filter(
        (key) =>
          !serializedOthers.some(
            (other) => other.avatarUrl.includes(key) || other.tilesText.includes(key)
          )
      );

      if (keysToDelete.length > 0) {
        await utapi.deleteFiles(keysToDelete);
        await db
          .delete(mediaAssets)
          .where(
            and(
              eq(mediaAssets.userId, session.user.id),
              inArray(mediaAssets.fileKey, keysToDelete)
            )
          );
      }
    }
  } catch {
    void 0;
  }

  revalidatePath(`/${normalized}`);
  revalidatePath(`/${normalized}/opengraph-image`);
  if (updated.showcaseStatus === 'approved') {
    revalidatePath('/showcase');
  }

  return NextResponse.json(updated);
}
