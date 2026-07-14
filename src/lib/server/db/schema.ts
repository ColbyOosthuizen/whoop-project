import { sqliteTable, text, integer, uniqueIndex } from 'drizzle-orm/sqlite-core';

export const user = sqliteTable('user', {
	id: text('id').primaryKey(),
	name: text('name').notNull(),
	email: text('email').notNull().unique(),
	timezone: text('timezone').notNull(),
	passwordHash: text('password_hash').notNull(),
	googleAccessToken: text('google_access_token'),
	googleRefreshToken: text('google_refresh_token'),
	googleTokenExpiry: integer('google_token_expiry'),
	googleConnected: integer('google_connected').notNull().default(0),
	createdAt: integer('created_at').notNull()
});

export const session = sqliteTable('session', {
	id: text('id').primaryKey(),
	userId: text('user_id').notNull().references(() => user.id, { onDelete: 'cascade' }),
	expiresAt: integer('expires_at').notNull()
});

export const booking = sqliteTable('booking', {
	id: text('id').primaryKey(),
	proposerId: text('proposer_id').notNull().references(() => user.id),
	recipientId: text('recipient_id').notNull().references(() => user.id),
	startUtc: integer('start_utc').notNull(),
	endUtc: integer('end_utc').notNull(),
	note: text('note'),
	category: text('category'),
	memory: text('memory'),
	status: text('status').notNull().default('pending'),
	proposerEventId: text('proposer_event_id'),
	recipientEventId: text('recipient_event_id'),
	createdAt: integer('created_at').notNull(),
	updatedAt: integer('updated_at').notNull()
});

export const pushSubscription = sqliteTable('push_subscription', {
	id: text('id').primaryKey(),
	userId: text('user_id').notNull().references(() => user.id, { onDelete: 'cascade' }),
	endpoint: text('endpoint').notNull().unique(),
	p256dh: text('p256dh').notNull(),
	auth: text('auth').notNull(),
	createdAt: integer('created_at').notNull()
});

export const question = sqliteTable('question', {
	id: text('id').primaryKey(),
	authorId: text('author_id').notNull().references(() => user.id),
	recipientId: text('recipient_id').notNull().references(() => user.id),
	question: text('question').notNull(),
	answer: text('answer'),
	answeredAt: integer('answered_at'),
	createdAt: integer('created_at').notNull()
});
