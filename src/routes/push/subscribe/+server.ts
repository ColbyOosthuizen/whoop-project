import { db } from '$lib/server/db';
import { pushSubscription } from '$lib/server/db/schema';
import { eq } from 'drizzle-orm';
import { generateId } from '$lib/server/auth';
import type { RequestHandler } from './$types';
import { json } from '@sveltejs/kit';

export const POST: RequestHandler = async ({ request, locals }) => {
	if (!locals.user) return json({ error: 'Unauthorized' }, { status: 401 });

	const { endpoint, p256dh, auth } = await request.json();

	if (!endpoint || !p256dh || !auth) {
		return json({ error: 'Missing subscription data' }, { status: 400 });
	}

	const id = generateId();
	db.insert(pushSubscription).values({
		id,
		userId: locals.user.id,
		endpoint,
		p256dh,
		auth,
		createdAt: Math.floor(Date.now() / 1000)
	}).run();

	return json({ success: true });
};
