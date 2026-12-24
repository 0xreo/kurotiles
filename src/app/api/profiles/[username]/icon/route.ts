import { createElement } from 'react';
import { readFile } from 'node:fs/promises';
import path from 'node:path';
import { ImageResponse } from 'next/og';
import { NextRequest, NextResponse } from 'next/server';
import { eq } from 'drizzle-orm';
import sharp from 'sharp';
import { db } from '@/db';
import { profiles } from '@/db/schema';
import { fetchSafeImageBuffer } from '@/lib/imageFetch';
import { usernameSchema } from '@/lib/schemas';

export const runtime = 'nodejs';

const ICON_CACHE_CONTROL =
  'public, max-age=86400, s-maxage=86400, stale-while-revalidate=604800';

const CIRCLE_MASK_SVG = Buffer.from(
  '<svg width="128" height="128"><circle cx="64" cy="64" r="64" fill="#ffffff"/></svg>'
);

async function loadBoldFont(): Promise<Buffer | null> {
  try {
    const fontPath = path.join(
      process.cwd(),
      'node_modules',
      '@fontsource',
      'plus-jakarta-sans',
      'files',
      'plus-jakarta-sans-latin-700-normal.woff'
    );
    return await readFile(fontPath);
  } catch {
    return null;
  }
}

export async function GET(
  request: NextRequest,
  context: { params: Promise<{ username: string }> }
) {
  const { username } = await context.params;
  const parsed = usernameSchema.safeParse(username.trim().toLowerCase());
  if (!parsed.success) {
    return new NextResponse(null, { status: 404 });
  }

  const normalizedUsername = parsed.data;
  const rows = await db
    .select({
      avatarUrl: profiles.avatarUrl,
      displayName: profiles.displayName,
    })
    .from(profiles)
    .where(eq(profiles.username, normalizedUsername))
    .limit(1);

  const profile = rows[0];
  if (!profile) {
    return new NextResponse(null, { status: 404 });
  }

  const shape =
    request.nextUrl.searchParams.get('shape') === 'square' ? 'square' : 'circle';

  if (profile.avatarUrl) {
    try {
      const imageBuffer = await fetchSafeImageBuffer(profile.avatarUrl, {
        maxBytes: 3 * 1024 * 1024,
        timeoutMs: 2500,
      });

      if (imageBuffer && imageBuffer.byteLength > 0) {
        const pngBuffer =
          shape === 'circle'
            ? await sharp(imageBuffer)
                .resize(128, 128, { fit: 'cover', position: 'centre' })
                .ensureAlpha()
                .composite([{ input: CIRCLE_MASK_SVG, blend: 'dest-in' }])
                .png({ compressionLevel: 9 })
                .toBuffer()
            : await sharp(imageBuffer)
                .resize(180, 180, { fit: 'cover', position: 'centre' })
                .flatten({ background: '#ffffff' })
                .png({ compressionLevel: 9 })
                .toBuffer();

        return new NextResponse(new Uint8Array(pngBuffer), {
          status: 200,
          headers: {
            'Content-Type': 'image/png',
            'Cache-Control': ICON_CACHE_CONTROL,
          },
        });
      }
    } catch {
      void 0;
    }
  }

  const initial =
    profile.displayName.trim().charAt(0).toUpperCase() ||
    normalizedUsername.charAt(0).toUpperCase();
  const fontData = await loadBoldFont();
  const iconSize = shape === 'square' ? 180 : 128;

  return new ImageResponse(
    createElement(
      'div',
      {
        style: {
          width: iconSize,
          height: iconSize,
          borderRadius: shape === 'circle' ? 999 : 0,
          backgroundColor: '#18181B',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          color: '#FFFFFF',
          fontFamily: 'Plus Jakarta Sans',
          fontSize: shape === 'square' ? 84 : 62,
          fontWeight: 700,
          lineHeight: 1,
        },
      },
      initial
    ),
    {
      width: iconSize,
      height: iconSize,
      ...(fontData
        ? {
            fonts: [
              {
                name: 'Plus Jakarta Sans',
                data: fontData,
                weight: 700,
                style: 'normal',
              },
            ],
          }
        : {}),
      headers: {
        'Content-Type': 'image/png',
        'Cache-Control': ICON_CACHE_CONTROL,
      },
    }
  );
}
