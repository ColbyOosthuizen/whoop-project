import { db } from '$lib/server/db';
import { user } from '$lib/server/db/schema';
import { eq } from 'drizzle-orm';
import { verifyPassword, createSession, setSessionTokenCookie } from '$lib/server/auth';
import { json } from '@sveltejs/kit';
import type { RequestHandler } from './$types';

export const POST: RequestHandler = async ({ request, cookies }) => {
	const { email, password } = await request.json();

	if (!email || !password) {
		return json({ error: 'Email and password required' }, { status: 400 });
	}

	const u = db.select().from(user).where(eq(user.email, email)).get();
	if (!u) {
		return json({ error: 'Invalid email or password' }, { status: 401 });
	}

	if (!verifyPassword(password, u.passwordHash)) {
		return json({ error: 'Invalid email or password' }, { status: 401 });
	}

	const sessionData = await createSession(u.id);
	setSessionTokenCookie({ cookies } as any, sessionData.token, sessionData.expiresAt);

	return json({ success: true });
};
