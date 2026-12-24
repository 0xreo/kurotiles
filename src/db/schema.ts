import { index, jsonb, pgTable, text, timestamp, uniqueIndex } from 'drizzle-orm/pg-core';
import { ProfileTheme, ShowcaseCategory, ShowcaseStatus, Tile } from '@/types/kurotiles';
import { user } from './auth-schema';

export * from './auth-schema';

export const profiles = pgTable(
  'profiles',
  {
    id: text('id').primaryKey(),
    userId: text('user_id')
      .notNull()
      .unique()
      .references(() => user.id, { onDelete: 'cascade' }),
    username: text('username').notNull().unique(),
    displayName: text('display_name').notNull(),
    bio: text('bio').notNull().default(''),
    avatarUrl: text('avatar_url'),
    tiles: jsonb('tiles').$type<Tile[]>().notNull().default([]),
    theme: text('theme').$type<ProfileTheme>().notNull().default('light'),
    showcaseStatus: text('showcase_status')
      .$type<ShowcaseStatus>()
      .notNull()
      .default('none'),
    showcaseCategory: text('showcase_category').$type<ShowcaseCategory>(),
    showcaseTagline: text('showcase_tagline'),
    showcaseSubmittedAt: timestamp('showcase_submitted_at'),
    showcaseFeaturedAt: timestamp('showcase_featured_at'),
    createdAt: timestamp('created_at').defaultNow().notNull(),
    updatedAt: timestamp('updated_at').defaultNow().notNull(),
  },
  (table) => [index('profiles_showcase_status_idx').on(table.showcaseStatus)]
);

export const mediaAssets = pgTable(
  'media_assets',
  {
    id: text('id').primaryKey(),
    userId: text('user_id')
      .notNull()
      .references(() => user.id, { onDelete: 'cascade' }),
    hash: text('hash').notNull(),
    fileKey: text('file_key').notNull().unique(),
    url: text('url').notNull(),
    createdAt: timestamp('created_at').defaultNow().notNull(),
  },
  (table) => [uniqueIndex('media_assets_user_id_hash_idx').on(table.userId, table.hash)]
);
