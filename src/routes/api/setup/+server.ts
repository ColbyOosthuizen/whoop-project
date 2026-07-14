import { db } from '$lib/server/db';
import { user } from '$lib/server/db/schema';
import { eq, count } from 'drizzle-orm';
import { hashPassword, generateId } from '$lib/server/auth';
import { createHash } from 'node:crypto';
import { TOKEN_ENCRYPTION_KEY } from '$env/static/private';
import { json } from '@sveltejs/kit';
import type { RequestHandler } from './$types';

export const POST: RequestHandler = async ({ request, url }) => {
	const { name, email, password, timezone, step, code } = await request.json();

	if (!name || !email || !password) {
		return json({ error: 'All fields required' }, { status: 400 });
	}
	if (password.length < 8) {
		return json({ error: 'Password must be at least 8 characters' }, { status: 400 });
	}

	const userCount = (db.select({ count: count() }).from(user).all()[0]?.count || 0) as number;

	if (userCount >= 2) {
		return json({ error: 'Both accounts already created' }, { status: 400 });
	}

	const existing = db.select().from(user).where(eq(user.email, email)).get();
	if (existing) {
		return json({ error: 'Email already registered' }, { status: 400 });
	}

	if (userCount === 1) {
		const firstUser = db.select().from(user).all()[0];
		const expectedCode = createHash('sha256').update(firstUser.id + (TOKEN_ENCRYPTION_KEY || 'fallback')).digest('hex').substring(0, 10);
		if (code !== expectedCode) {
			return json({ error: 'Invalid invite code' }, { status: 403 });
		}
	}

	const id = generateId();
	const passwordHash = hashPassword(password);

	db.insert(user).values({
		id,
		name,
		email,
		timezone,
		passwordHash,
		createdAt: Math.floor(Date.now() / 1000)
	}).run();

	return json({ success: true });
};
