import { NextRequest, NextResponse } from 'next/server';
import { revalidatePath } from 'next/cache';
import { headers } from 'next/headers';
import { eq } from 'drizzle-orm';
import { auth } from '@/lib/auth';
import { db } from '@/db';
import { profiles } from '@/db/schema';
import { showcaseSubmissionInputSchema, usernameSchema } from '@/lib/schemas';

export async function POST(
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

  const rows = await db
    .select({
      id: profiles.id,
      userId: profiles.userId,
      username: profiles.username,
      displayName: profiles.displayName,
      tiles: profiles.tiles,
      showcaseStatus: profiles.showcaseStatus,
    })
    .from(profiles)
    .where(eq(profiles.username, parsedUsername.data))
    .limit(1);

  const existing = rows[0];
  if (!existing) {
    return NextResponse.json({ error: 'Profile not found.' }, { status: 404 });
  }
  if (existing.userId !== session.user.id) {
    return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: 'Invalid JSON body.' }, { status: 400 });
  }

  const parsed = showcaseSubmissionInputSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message ?? 'Invalid submission details.' },
      { status: 400 }
    );
  }

  const nonSectionCount = existing.tiles.filter((tile) => tile.type !== 'section').length;
  if (existing.displayName.trim().length === 0 || nonSectionCount < 3) {
    return NextResponse.json(
      { error: 'Add a display name and at least 3 tiles before submitting to the Showcase.' },
      { status: 400 }
    );
  }

  const nextTagline = parsed.data.tagline?.trim() ? parsed.data.tagline.trim() : null;
  const now = new Date();
  const staysApproved = existing.showcaseStatus === 'approved';

  const [updated] = await db
    .update(profiles)
    .set({
      showcaseStatus: staysApproved ? 'approved' : 'pending',
      showcaseCategory: parsed.data.category,
      showcaseTagline: nextTagline,
      showcaseSubmittedAt: staysApproved ? undefined : now,
      updatedAt: now,
    })
    .where(eq(profiles.id, existing.id))
    .returning({
      showcaseStatus: profiles.showcaseStatus,
      showcaseCategory: profiles.showcaseCategory,
      showcaseTagline: profiles.showcaseTagline,
    });

  if (staysApproved) {
    revalidatePath('/showcase');
  }

  return NextResponse.json(updated);
}

export async function DELETE(
  _request: NextRequest,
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

  const rows = await db
    .select({
      id: profiles.id,
      userId: profiles.userId,
    })
    .from(profiles)
    .where(eq(profiles.username, parsedUsername.data))
    .limit(1);

  const existing = rows[0];
  if (!existing) {
    return NextResponse.json({ error: 'Profile not found.' }, { status: 404 });
  }
  if (existing.userId !== session.user.id) {
    return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
  }

  const [updated] = await db
    .update(profiles)
    .set({
      showcaseStatus: 'none',
      showcaseFeaturedAt: null,
      updatedAt: new Date(),
    })
    .where(eq(profiles.id, existing.id))
    .returning({
      showcaseStatus: profiles.showcaseStatus,
      showcaseCategory: profiles.showcaseCategory,
      showcaseTagline: profiles.showcaseTagline,
    });

  revalidatePath('/showcase');

  return NextResponse.json(updated);
}
