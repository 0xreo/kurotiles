import { NextRequest, NextResponse } from 'next/server';
import { eq } from 'drizzle-orm';
import { z } from 'zod';
import { db } from '@/db';
import { profiles, user } from '@/db/schema';
import { purgeUserCompletely, requireAdminSession } from '@/lib/admin';

const purgeConfirmSchema = z.object({
  confirm: z.string().trim().min(1).max(200),
});

export async function DELETE(
  request: NextRequest,
  context: { params: Promise<{ userId: string }> }
) {
  const adminSession = await requireAdminSession();
  if (!adminSession) {
    return new NextResponse(null, { status: 404 });
  }

  const { userId } = await context.params;
  if (userId === adminSession.user.id) {
    return NextResponse.json(
      { error: 'Cannot purge your own admin account.' },
      { status: 400 }
    );
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: 'Invalid JSON body.' }, { status: 400 });
  }

  const parsed = purgeConfirmSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message ?? 'Confirmation is required.' },
      { status: 400 }
    );
  }

  const [userRows, profileRows] = await Promise.all([
    db
      .select({ id: user.id, email: user.email })
      .from(user)
      .where(eq(user.id, userId))
      .limit(1),
    db
      .select({ username: profiles.username })
      .from(profiles)
      .where(eq(profiles.userId, userId))
      .limit(1),
  ]);

  const targetUser = userRows[0];
  if (!targetUser) {
    return NextResponse.json({ error: 'User not found.' }, { status: 404 });
  }

  const targetProfile = profileRows[0] ?? null;
  const expectedConfirm = targetProfile
    ? targetProfile.username.toLowerCase()
    : targetUser.email.toLowerCase();

  if (parsed.data.confirm.toLowerCase() !== expectedConfirm) {
    return NextResponse.json(
      { error: 'Confirmation does not match the target user.' },
      { status: 400 }
    );
  }

  try {
    const purged = await purgeUserCompletely(userId);
    if (!purged) {
      return NextResponse.json({ error: 'User not found.' }, { status: 404 });
    }
    return NextResponse.json(purged);
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Unable to purge user.';
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
