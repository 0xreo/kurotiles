import { jsonb, pgTable, text, timestamp } from 'drizzle-orm/pg-core';
import { Tile } from '@/types/kurotiles';
import { user } from './auth-schema';

export * from './auth-schema';

export const profiles = pgTable('profiles', {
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
  createdAt: timestamp('created_at').defaultNow().notNull(),
  updatedAt: timestamp('updated_at').defaultNow().notNull(),
});
