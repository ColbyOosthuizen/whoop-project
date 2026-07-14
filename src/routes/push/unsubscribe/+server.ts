import { db } from '$lib/server/db';
import { pushSubscription } from '$lib/server/db/schema';
import { eq } from 'drizzle-orm';
import type { RequestHandler } from './$types';
import { json } from '@sveltejs/kit';

export const POST: RequestHandler = async ({ request, locals }) => {
	if (!locals.user) return json({ error: 'Unauthorized' }, { status: 401 });

	const { endpoint } = await request.json();
	if (!endpoint) return json({ error: 'Missing endpoint' }, { status: 400 });

	db.delete(pushSubscription).where(eq(pushSubscription.endpoint, endpoint)).run();
	return json({ success: true });
};
