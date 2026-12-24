import { NextRequest, NextResponse } from 'next/server';
import { revalidatePath } from 'next/cache';
import { headers } from 'next/headers';
import { eq, or } from 'drizzle-orm';
import { auth } from '@/lib/auth';
import { db } from '@/db';
import { profiles } from '@/db/schema';
import { createProfileInputSchema } from '@/lib/schemas';

export async function POST(request: NextRequest) {
  const reqHeaders = await headers();
  const session = await auth.api.getSession({ headers: reqHeaders });
  if (!session?.user) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: 'Invalid JSON body.' }, { status: 400 });
  }

  const parsed = createProfileInputSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message ?? 'Invalid profile payload.' },
      { status: 400 }
    );
  }

  const existing = await db
    .select({ id: profiles.id, userId: profiles.userId, username: profiles.username })
    .from(profiles)
    .where(or(eq(profiles.userId, session.user.id), eq(profiles.username, parsed.data.username)))
    .limit(1);

  if (existing.length > 0) {
    const conflict = existing[0];
    const message =
      conflict.userId === session.user.id
        ? 'You have already claimed a profile.'
        : 'This username is already taken.';
    return NextResponse.json({ error: message }, { status: 409 });
  }

  const [created] = await db
    .insert(profiles)
    .values({
      id: crypto.randomUUID(),
      userId: session.user.id,
      username: parsed.data.username,
      displayName: parsed.data.displayName,
      bio: parsed.data.bio,
      avatarUrl: parsed.data.avatarUrl ?? null,
      tiles: parsed.data.tiles,
      theme: parsed.data.theme,
    })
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

  revalidatePath(`/${created.username}`);
  revalidatePath(`/${created.username}/opengraph-image`);

  return NextResponse.json(created, { status: 201 });
}
