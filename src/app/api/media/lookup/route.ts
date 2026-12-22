import { NextRequest, NextResponse } from 'next/server';
import { headers } from 'next/headers';
import { and, eq } from 'drizzle-orm';
import { z } from 'zod';
import { auth } from '@/lib/auth';
import { db } from '@/db';
import { mediaAssets } from '@/db/schema';

const sha256Schema = z
  .string()
  .trim()
  .toLowerCase()
  .regex(/^[a-f0-9]{64}$/, 'Invalid SHA-256 hash.');

export async function GET(request: NextRequest) {
  const session = await auth.api.getSession({ headers: await headers() });
  if (!session?.user) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  const rawHash = request.nextUrl.searchParams.get('hash') ?? '';
  const parsed = sha256Schema.safeParse(rawHash);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message ?? 'Invalid hash.' },
      { status: 400 }
    );
  }

  const rows = await db
    .select({
      url: mediaAssets.url,
      fileKey: mediaAssets.fileKey,
    })
    .from(mediaAssets)
    .where(and(eq(mediaAssets.userId, session.user.id), eq(mediaAssets.hash, parsed.data)))
    .limit(1);

  const asset = rows[0];
  if (!asset) {
    return NextResponse.json({ exists: false });
  }

  return NextResponse.json({
    exists: true,
    url: asset.url,
    key: asset.fileKey,
  });
}
