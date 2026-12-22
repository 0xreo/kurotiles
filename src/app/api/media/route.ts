import { NextRequest, NextResponse } from 'next/server';
import { headers } from 'next/headers';
import { and, eq, ne, or, sql } from 'drizzle-orm';
import { z } from 'zod';
import { auth } from '@/lib/auth';
import { db } from '@/db';
import { mediaAssets, profiles } from '@/db/schema';
import { isValidUploadThingAsset } from '@/lib/uploadthing-assets';
import { utapi } from '@/lib/utapi';

const registerMediaSchema = z.object({
  hash: z
    .string()
    .trim()
    .toLowerCase()
    .regex(/^[a-f0-9]{64}$/, 'Invalid SHA-256 hash.'),
  fileKey: z.string().trim().min(1).max(256),
  url: z
    .string()
    .trim()
    .max(2048)
    .refine((value) => {
      try {
        return new URL(value).protocol === 'https:';
      } catch {
        return false;
      }
    }, 'URL must use https://.'),
});

const deleteMediaSchema = z.object({
  fileKey: z.string().trim().min(1).max(256),
});

export async function POST(request: NextRequest) {
  const session = await auth.api.getSession({ headers: await headers() });
  if (!session?.user) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: 'Invalid JSON body.' }, { status: 400 });
  }

  const parsed = registerMediaSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message ?? 'Invalid media payload.' },
      { status: 400 }
    );
  }

  const { hash, fileKey, url } = parsed.data;

  if (!isValidUploadThingAsset(url, fileKey)) {
    return NextResponse.json(
      { error: 'Invalid UploadThing asset URL or key.' },
      { status: 400 }
    );
  }

  const existingByKey = await db
    .select({
      userId: mediaAssets.userId,
    })
    .from(mediaAssets)
    .where(eq(mediaAssets.fileKey, fileKey))
    .limit(1);

  if (existingByKey[0] && existingByKey[0].userId !== session.user.id) {
    return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
  }

  const otherProfileRefs = await db
    .select({ id: profiles.id })
    .from(profiles)
    .where(
      and(
        ne(profiles.userId, session.user.id),
        or(
          sql`strpos(coalesce(${profiles.avatarUrl}, ''), ${fileKey}) > 0`,
          sql`strpos(${profiles.tiles}::text, ${fileKey}) > 0`
        )
      )
    )
    .limit(1);

  if (otherProfileRefs.length > 0) {
    return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
  }

  const inserted = await db
    .insert(mediaAssets)
    .values({
      id: crypto.randomUUID(),
      userId: session.user.id,
      hash,
      fileKey,
      url,
    })
    .onConflictDoNothing()
    .returning({
      url: mediaAssets.url,
      fileKey: mediaAssets.fileKey,
    });

  if (inserted.length > 0) {
    return NextResponse.json(
      { url: inserted[0].url, key: inserted[0].fileKey },
      { status: 201 }
    );
  }

  const existingRows = await db
    .select({
      url: mediaAssets.url,
      fileKey: mediaAssets.fileKey,
    })
    .from(mediaAssets)
    .where(and(eq(mediaAssets.userId, session.user.id), eq(mediaAssets.hash, hash)))
    .limit(1);

  const existing = existingRows[0];
  if (existing) {
    return NextResponse.json({ url: existing.url, key: existing.fileKey });
  }

  const ownKeyRows = await db
    .select({
      url: mediaAssets.url,
      fileKey: mediaAssets.fileKey,
    })
    .from(mediaAssets)
    .where(and(eq(mediaAssets.userId, session.user.id), eq(mediaAssets.fileKey, fileKey)))
    .limit(1);

  if (ownKeyRows[0]) {
    return NextResponse.json({ url: ownKeyRows[0].url, key: ownKeyRows[0].fileKey });
  }

  return NextResponse.json({ error: 'Media asset conflict.' }, { status: 409 });
}

export async function DELETE(request: NextRequest) {
  const session = await auth.api.getSession({ headers: await headers() });
  if (!session?.user) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: 'Invalid JSON body.' }, { status: 400 });
  }

  const parsed = deleteMediaSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message ?? 'Invalid file key.' },
      { status: 400 }
    );
  }

  const { fileKey } = parsed.data;

  const ownedRows = await db
    .select({
      id: mediaAssets.id,
      fileKey: mediaAssets.fileKey,
    })
    .from(mediaAssets)
    .where(and(eq(mediaAssets.userId, session.user.id), eq(mediaAssets.fileKey, fileKey)))
    .limit(1);

  if (ownedRows.length === 0) {
    return NextResponse.json({ error: 'Media asset not found.' }, { status: 404 });
  }

  const profileRefs = await db
    .select({ id: profiles.id })
    .from(profiles)
    .where(
      or(
        sql`strpos(coalesce(${profiles.avatarUrl}, ''), ${fileKey}) > 0`,
        sql`strpos(${profiles.tiles}::text, ${fileKey}) > 0`
      )
    )
    .limit(1);

  if (profileRefs.length > 0) {
    return NextResponse.json(
      { error: 'Media asset is referenced by a profile.' },
      { status: 409 }
    );
  }

  try {
    await utapi.deleteFiles([fileKey]);
  } catch {
    return NextResponse.json(
      { error: 'Failed to delete remote file.' },
      { status: 502 }
    );
  }

  await db
    .delete(mediaAssets)
    .where(and(eq(mediaAssets.userId, session.user.id), eq(mediaAssets.fileKey, fileKey)));

  return NextResponse.json({ deleted: true, key: fileKey });
}
