import { revalidatePath } from 'next/cache';
import { headers } from 'next/headers';
import { and, count, desc, eq, inArray, ne, or, sql } from 'drizzle-orm';
import { db } from '@/db';
import { account, mediaAssets, profiles, user } from '@/db/schema';
import { auth } from '@/lib/auth';
import { extractUploadThingKeys } from '@/lib/uploadthing-assets';
import { utapi } from '@/lib/utapi';
import { ShowcaseCategory, ShowcaseStatus } from '@/types/kurotiles';

export interface AdminUserProfileSummary {
  username: string;
  displayName: string;
  tileCount: number;
  updatedAt: string;
}

export interface AdminUserRecord {
  id: string;
  name: string;
  email: string;
  image: string | null;
  createdAt: string;
  profile: AdminUserProfileSummary | null;
  mediaCount: number;
  providers: string[];
}

export interface AdminShowcaseSubmission {
  profileId: string;
  userId: string;
  username: string;
  displayName: string;
  avatarUrl: string | null;
  email: string;
  tileCount: number;
  showcaseStatus: Exclude<ShowcaseStatus, 'none'>;
  showcaseCategory: ShowcaseCategory | null;
  showcaseTagline: string | null;
  showcaseSubmittedAt: string | null;
  showcaseFeaturedAt: string | null;
}

export interface AdminDashboardStats {
  totalUsers: number;
  totalProfiles: number;
  totalMediaAssets: number;
  unboardedUsers: number;
}

export interface AdminDashboardData {
  stats: AdminDashboardStats;
  users: AdminUserRecord[];
  showcaseSubmissions: AdminShowcaseSubmission[];
}

export interface PurgeUserResult {
  deletedUserId: string;
  deletedEmail: string;
  deletedUsername: string | null;
  deletedMediaCount: number;
}

const MAX_ADMIN_USERS = 200;
const UPLOADTHING_DELETE_CHUNK = 100;

export async function requireAdminSession() {
  const adminUserId = process.env.ADMIN_USER_ID?.trim();
  const adminEmail = process.env.ADMIN_EMAIL?.trim().toLowerCase();

  if (!adminUserId || !adminEmail) {
    return null;
  }

  const currentSession = await auth.api.getSession({ headers: await headers() });
  if (!currentSession?.user) {
    return null;
  }

  if (
    currentSession.user.id !== adminUserId ||
    currentSession.user.email.trim().toLowerCase() !== adminEmail
  ) {
    return null;
  }

  return currentSession;
}

const SHOWCASE_ORDER_RANK: Record<Exclude<ShowcaseStatus, 'none'>, number> = {
  pending: 0,
  approved: 1,
  rejected: 2,
};

export async function getAdminDashboardData(): Promise<AdminDashboardData> {
  const [userCountRows, profileCountRows, mediaCountRows, userRows, showcaseRows] = await Promise.all([
    db.select({ total: count() }).from(user),
    db.select({ total: count() }).from(profiles),
    db.select({ total: count() }).from(mediaAssets),
    db
      .select({
        id: user.id,
        name: user.name,
        email: user.email,
        image: user.image,
        createdAt: user.createdAt,
      })
      .from(user)
      .orderBy(desc(user.createdAt))
      .limit(MAX_ADMIN_USERS),
    db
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
        showcaseFeaturedAt: profiles.showcaseFeaturedAt,
      })
      .from(profiles)
      .innerJoin(user, eq(profiles.userId, user.id))
      .where(inArray(profiles.showcaseStatus, ['pending', 'approved', 'rejected'])),
  ]);

  const totalUsers = Number(userCountRows[0]?.total ?? 0);
  const totalProfiles = Number(profileCountRows[0]?.total ?? 0);
  const totalMediaAssets = Number(mediaCountRows[0]?.total ?? 0);
  const unboardedUsers = Math.max(0, totalUsers - totalProfiles);

  const userIds = userRows.map((row) => row.id);
  const profileMap = new Map<string, AdminUserProfileSummary>();
  const mediaCountMap = new Map<string, number>();
  const providerMap = new Map<string, Set<string>>();

  if (userIds.length > 0) {
    const [profileRows, mediaGroupRows, accountRows] = await Promise.all([
      db
        .select({
          userId: profiles.userId,
          username: profiles.username,
          displayName: profiles.displayName,
          tiles: profiles.tiles,
          updatedAt: profiles.updatedAt,
        })
        .from(profiles)
        .where(inArray(profiles.userId, userIds)),
      db
        .select({
          userId: mediaAssets.userId,
          total: count(),
        })
        .from(mediaAssets)
        .where(inArray(mediaAssets.userId, userIds))
        .groupBy(mediaAssets.userId),
      db
        .select({
          userId: account.userId,
          providerId: account.providerId,
        })
        .from(account)
        .where(inArray(account.userId, userIds)),
    ]);

    for (const row of profileRows) {
      profileMap.set(row.userId, {
        username: row.username,
        displayName: row.displayName,
        tileCount: row.tiles.length,
        updatedAt: row.updatedAt.toISOString(),
      });
    }

    for (const row of mediaGroupRows) {
      mediaCountMap.set(row.userId, Number(row.total ?? 0));
    }

    for (const row of accountRows) {
      let set = providerMap.get(row.userId);
      if (!set) {
        set = new Set<string>();
        providerMap.set(row.userId, set);
      }
      set.add(row.providerId);
    }
  }

  const users: AdminUserRecord[] = userRows.map((row) => ({
    id: row.id,
    name: row.name,
    email: row.email,
    image: row.image,
    createdAt: row.createdAt.toISOString(),
    profile: profileMap.get(row.id) ?? null,
    mediaCount: mediaCountMap.get(row.id) ?? 0,
    providers: Array.from(providerMap.get(row.id) ?? []),
  }));

  const showcaseSubmissions: AdminShowcaseSubmission[] = showcaseRows
    .filter(
      (
        row
      ): row is typeof row & {
        showcaseStatus: Exclude<ShowcaseStatus, 'none'>;
      } => row.showcaseStatus !== 'none'
    )
    .map((row) => ({
      profileId: row.profileId,
      userId: row.userId,
      username: row.username,
      displayName: row.displayName,
      avatarUrl: row.avatarUrl,
      email: row.email,
      tileCount: row.tiles.filter((tile) => tile.type !== 'section').length,
      showcaseStatus: row.showcaseStatus,
      showcaseCategory: row.showcaseCategory ?? null,
      showcaseTagline: row.showcaseTagline ?? null,
      showcaseSubmittedAt: row.showcaseSubmittedAt
        ? row.showcaseSubmittedAt.toISOString()
        : null,
      showcaseFeaturedAt: row.showcaseFeaturedAt
        ? row.showcaseFeaturedAt.toISOString()
        : null,
    }))
    .sort((a, b) => {
      const rankDiff =
        SHOWCASE_ORDER_RANK[a.showcaseStatus] -
        SHOWCASE_ORDER_RANK[b.showcaseStatus];
      if (rankDiff !== 0) {
        return rankDiff;
      }
      if (a.showcaseStatus === 'approved') {
        const bTime = b.showcaseFeaturedAt ? Date.parse(b.showcaseFeaturedAt) : 0;
        const aTime = a.showcaseFeaturedAt ? Date.parse(a.showcaseFeaturedAt) : 0;
        return bTime - aTime;
      }
      const bSub = b.showcaseSubmittedAt ? Date.parse(b.showcaseSubmittedAt) : 0;
      const aSub = a.showcaseSubmittedAt ? Date.parse(a.showcaseSubmittedAt) : 0;
      return bSub - aSub;
    });

  return {
    stats: {
      totalUsers,
      totalProfiles,
      totalMediaAssets,
      unboardedUsers,
    },
    users,
    showcaseSubmissions,
  };
}

export async function purgeUserCompletely(
  targetUserId: string
): Promise<PurgeUserResult | null> {
  const [userRows, profileRows, ownedMediaRows] = await Promise.all([
    db
      .select({ id: user.id, email: user.email })
      .from(user)
      .where(eq(user.id, targetUserId))
      .limit(1),
    db
      .select({
        username: profiles.username,
        avatarUrl: profiles.avatarUrl,
        tiles: profiles.tiles,
        showcaseStatus: profiles.showcaseStatus,
      })
      .from(profiles)
      .where(eq(profiles.userId, targetUserId))
      .limit(1),
    db
      .select({ fileKey: mediaAssets.fileKey })
      .from(mediaAssets)
      .where(eq(mediaAssets.userId, targetUserId)),
  ]);

  const targetUser = userRows[0];
  if (!targetUser) {
    return null;
  }

  const targetProfile = profileRows[0] ?? null;
  const candidateKeySet = new Set<string>(ownedMediaRows.map((row) => row.fileKey));
  if (targetProfile) {
    const profileKeys = extractUploadThingKeys(targetProfile.avatarUrl, targetProfile.tiles);
    for (const key of profileKeys) {
      candidateKeySet.add(key);
    }
  }

  const candidateKeys = Array.from(candidateKeySet);
  let keysToDelete: string[] = [];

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
      .where(and(ne(profiles.userId, targetUserId), or(...refConditions)));

    const referencedElsewhere = new Set<string>();
    for (const other of otherProfiles) {
      const otherKeys = extractUploadThingKeys(other.avatarUrl, other.tiles);
      for (const key of otherKeys) {
        referencedElsewhere.add(key);
      }
    }

    keysToDelete = candidateKeys.filter((key) => !referencedElsewhere.has(key));
  }

  for (let i = 0; i < keysToDelete.length; i += UPLOADTHING_DELETE_CHUNK) {
    const chunk = keysToDelete.slice(i, i + UPLOADTHING_DELETE_CHUNK);
    const deleteResult = await utapi.deleteFiles(chunk);
    if (deleteResult && deleteResult.success === false) {
      throw new Error('Failed to delete UploadThing media assets.');
    }
  }

  await db.delete(user).where(eq(user.id, targetUserId));

  if (targetProfile?.username) {
    revalidatePath(`/${targetProfile.username}`);
    revalidatePath(`/${targetProfile.username}/opengraph-image`);
  }
  if (targetProfile?.showcaseStatus === 'approved') {
    revalidatePath('/showcase');
  }

  return {
    deletedUserId: targetUserId,
    deletedEmail: targetUser.email,
    deletedUsername: targetProfile?.username ?? null,
    deletedMediaCount: keysToDelete.length,
  };
}
