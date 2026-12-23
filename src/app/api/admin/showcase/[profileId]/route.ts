import { NextRequest, NextResponse } from 'next/server';
import { revalidatePath } from 'next/cache';
import { eq } from 'drizzle-orm';
import { z } from 'zod';
import { db } from '@/db';
import { profiles, user } from '@/db/schema';
import { AdminShowcaseSubmission, requireAdminSession } from '@/lib/admin';

const moderateShowcaseSchema = z.object({
  status: z.enum(['approved', 'rejected']),
});

export async function PATCH(
  request: NextRequest,
  context: { params: Promise<{ profileId: string }> }
) {
  const adminSession = await requireAdminSession();
  if (!adminSession) {
    return new NextResponse(null, { status: 404 });
  }

  const { profileId } = await context.params;
  const trimmedId = profileId.trim();
  if (!trimmedId) {
    return NextResponse.json({ error: 'Profile not found.' }, { status: 404 });
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: 'Invalid JSON body.' }, { status: 400 });
  }

  const parsed = moderateShowcaseSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message ?? 'Invalid status.' },
      { status: 400 }
    );
  }

  const existingRows = await db
    .select({
      profileId: profiles.id,
      userId: profiles.userId,
      username: profiles.username,
      displayName: profiles.displayName,
      avatarUrl: profiles.avatarUrl,
      email: user.email,
      tiles: profiles.tiles,
      showcaseStatus: profiles.showcaseStatus,
      showcaseCategory: profiles.showcaseCategory,
      showcaseTagline: profiles.showcaseTagline,
      showcaseSubmittedAt: profiles.showcaseSubmittedAt,
    })
    .from(profiles)
    .innerJoin(user, eq(profiles.userId, user.id))
    .where(eq(profiles.id, trimmedId))
    .limit(1);

  const existing = existingRows[0];
  if (!existing) {
    return NextResponse.json({ error: 'Profile not found.' }, { status: 404 });
  }
  if (existing.showcaseStatus === 'none') {
    return NextResponse.json(
      { error: 'User has not submitted to Showcase.' },
      { status: 400 }
    );
  }

  const nextStatus = parsed.data.status;
  const now = new Date();
  const nextFeaturedAt = nextStatus === 'approved' ? now : null;

  await db
    .update(profiles)
    .set({
      showcaseStatus: nextStatus,
      showcaseFeaturedAt: nextFeaturedAt,
      updatedAt: now,
    })
    .where(eq(profiles.id, existing.profileId));

  revalidatePath('/showcase');

  const updated: AdminShowcaseSubmission = {
    profileId: existing.profileId,
    userId: existing.userId,
    username: existing.username,
    displayName: existing.displayName,
    avatarUrl: existing.avatarUrl,
    email: existing.email,
    tileCount: existing.tiles.filter((tile) => tile.type !== 'section').length,
    showcaseStatus: nextStatus,
    showcaseCategory: existing.showcaseCategory ?? null,
    showcaseTagline: existing.showcaseTagline ?? null,
    showcaseSubmittedAt: existing.showcaseSubmittedAt
      ? existing.showcaseSubmittedAt.toISOString()
      : null,
    showcaseFeaturedAt: nextFeaturedAt ? nextFeaturedAt.toISOString() : null,
  };

  return NextResponse.json(updated);
}
