import { NextRequest, NextResponse } from 'next/server';
import { headers } from 'next/headers';
import { eq } from 'drizzle-orm';
import { auth } from '@/lib/auth';
import { db } from '@/db';
import { profiles } from '@/db/schema';
import { usernameSchema } from '@/lib/schemas';

export async function GET(request: NextRequest) {
  const session = await auth.api.getSession({ headers: await headers() });
  if (!session?.user) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  const raw = request.nextUrl.searchParams.get('username') ?? '';
  const normalized = raw.trim().toLowerCase();

  const parsed = usernameSchema.safeParse(normalized);
  if (!parsed.success) {
    return NextResponse.json({
      available: false,
      reason: parsed.error.issues[0]?.message ?? 'Invalid username.',
    });
  }

  const existing = await db
    .select({ id: profiles.id })
    .from(profiles)
    .where(eq(profiles.username, parsed.data))
    .limit(1);

  if (existing.length > 0) {
    return NextResponse.json({
      available: false,
      reason: 'This username is already taken.',
    });
  }

  return NextResponse.json({ available: true });
}
