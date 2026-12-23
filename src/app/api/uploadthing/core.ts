import { count, eq } from 'drizzle-orm';
import { createUploadthing, type FileRouter } from 'uploadthing/next';
import { UploadThingError } from 'uploadthing/server';
import { db } from '@/db';
import { mediaAssets } from '@/db/schema';
import { auth } from '@/lib/auth';
import { MAX_USER_MEDIA_ASSETS } from '@/lib/schemas';

const f = createUploadthing();

export const ourFileRouter = {
  imageUploader: f(
    {
      image: {
        maxFileSize: '1MB',
        maxFileCount: 1,
      },
    },
    { awaitServerData: false }
  )
    .middleware(async ({ req }) => {
      const session = await auth.api.getSession({ headers: req.headers });
      if (!session?.user) {
        throw new UploadThingError('Unauthorized');
      }
      const rows = await db
        .select({ total: count() })
        .from(mediaAssets)
        .where(eq(mediaAssets.userId, session.user.id));
      const total = Number(rows[0]?.total ?? 0);
      if (total >= MAX_USER_MEDIA_ASSETS) {
        throw new UploadThingError(
          'You have reached the 30-image limit. Delete an unused image before uploading a new one.'
        );
      }
      return { userId: session.user.id };
    })
    .onUploadComplete(async ({ metadata, file }) => {
      return {
        uploadedBy: metadata.userId,
        url: file.ufsUrl,
        key: file.key,
      };
    }),
} satisfies FileRouter;

export type OurFileRouter = typeof ourFileRouter;
