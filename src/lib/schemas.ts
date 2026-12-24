import { z } from 'zod';

export const MAX_USER_MEDIA_ASSETS = 30;

const USERNAME_REGEX = /^[a-z0-9_-]{3,24}$/;

export const RESERVED_USERNAMES = new Set([
  'login',
  'signup',
  'claim',
  'onboarding',
  'demo',
  'api',
  'admin',
  'settings',
  'dashboard',
  'explore',
  'templates',
  'template',
  'showcase',
  'favicon.ico',
]);

export function isSafeUrlValue(raw: string): boolean {
  const trimmed = raw.trim();
  if (!trimmed) {
    return false;
  }
  if (trimmed.startsWith('/') && !trimmed.startsWith('//')) {
    return true;
  }
  try {
    const parsed = new URL(trimmed);
    return (
      parsed.protocol === 'https:' ||
      parsed.protocol === 'http:' ||
      parsed.protocol === 'mailto:'
    );
  } catch {
    return false;
  }
}

const safeUrlSchema = z
  .string()
  .trim()
  .max(2048, 'URL must be at most 2048 characters.')
  .refine(isSafeUrlValue, {
    message: 'URL must use https://, http://, mailto:, or a relative / path.',
  });

const optionalSafeUrlSchema = z
  .string()
  .trim()
  .max(2048, 'URL must be at most 2048 characters.')
  .refine((val) => val === '' || isSafeUrlValue(val), {
    message: 'URL must use https://, http://, mailto:, or a relative / path.',
  });

export const tileTypeSchema = z.enum(['link', 'photo', 'map', 'text', 'section']);

export const tileSizeSchema = z.enum(['1x1', '2x1', '1x2', '2x2', '4x1']);

export const platformIdSchema = z.enum([
  'x',
  'instagram',
  'github',
  'linkedin',
  'youtube',
  'spotify',
  'dribbble',
  'tiktok',
  'substack',
  'discord',
  'website',
]);

export const noteToneSchema = z.enum(['white', 'blue', 'pink', 'mint', 'cream', 'black']);

export const textVariantSchema = z.enum(['note', 'quote']);

export const quoteToneSchema = z.enum(['white', 'cream', 'dark']);

export const tileLayoutStateSchema = z.object({
  size: tileSizeSchema,
  order: z.number().int().min(0).max(500).optional(),
  x: z.number().int().min(0).max(12).optional(),
  y: z.number().int().min(0).max(500).optional(),
});

export const tileContentSchema = z.object({
  title: z.string().max(240),
  subtitle: z.string().max(240).optional(),
  url: optionalSafeUrlSchema.optional(),
  platform: platformIdSchema.optional(),
  actionLabel: z.string().max(60).optional(),
  handle: z.string().max(120).optional(),
  backgroundTint: z.string().max(32).optional(),
  imageUrl: optionalSafeUrlSchema.optional(),
  coverImageUrl: optionalSafeUrlSchema.optional(),
  previewImage: optionalSafeUrlSchema.optional(),
  favicon: optionalSafeUrlSchema.optional(),
  previewImages: z.array(safeUrlSchema).max(12).optional(),
  caption: z.string().max(240).optional(),
  locationLabel: z.string().max(160).optional(),
  latitude: z.number().min(-90).max(90).optional(),
  longitude: z.number().min(-180).max(180).optional(),
  zoom: z.number().min(1).max(20).optional(),
  noteTone: noteToneSchema.optional(),
  variant: textVariantSchema.optional(),
  author: z.string().max(80).optional(),
  tone: quoteToneSchema.optional(),
});

export const tileSchema = z.object({
  id: z.string().min(1).max(120),
  type: tileTypeSchema,
  content: tileContentSchema,
  layouts: z.object({
    desktop: tileLayoutStateSchema,
    mobile: tileLayoutStateSchema,
  }),
});

export const usernameSchema = z
  .string()
  .trim()
  .toLowerCase()
  .regex(USERNAME_REGEX, 'Use 3-24 lowercase letters, numbers, hyphens, or underscores.')
  .refine((value) => !RESERVED_USERNAMES.has(value), {
    message: 'This username is reserved.',
  });

export const profileThemeSchema = z.enum(['light', 'dark']);

export const createProfileInputSchema = z.object({
  username: usernameSchema,
  displayName: z.string().trim().min(1).max(80),
  bio: z.string().max(400).default(''),
  avatarUrl: optionalSafeUrlSchema.nullable().optional(),
  tiles: z.array(tileSchema).max(100).default([]),
  theme: profileThemeSchema.default('light'),
});

export const updateProfileInputSchema = z.object({
  displayName: z.string().trim().min(1).max(80).optional(),
  bio: z.string().max(400).optional(),
  avatarUrl: optionalSafeUrlSchema.nullable().optional(),
  tiles: z.array(tileSchema).max(100).optional(),
  theme: profileThemeSchema.optional(),
});

export const SHOWCASE_CATEGORIES = [
  'Tech & Dev',
  'Art & Design',
  'Founders',
  'Creators',
  'Writing',
] as const;

export const showcaseStatusSchema = z.enum(['none', 'pending', 'approved', 'rejected']);

export const showcaseCategorySchema = z.enum(SHOWCASE_CATEGORIES);

export const showcaseSubmissionInputSchema = z.object({
  category: showcaseCategorySchema,
  tagline: z.string().trim().max(100, 'Tagline must be at most 100 characters.').optional(),
});

export type CreateProfileInput = z.infer<typeof createProfileInputSchema>;
export type UpdateProfileInput = z.infer<typeof updateProfileInputSchema>;
export type ShowcaseSubmissionInput = z.infer<typeof showcaseSubmissionInputSchema>;
