import { db } from '$lib/server/db';
import { booking } from '$lib/server/db/schema';
import { eq } from 'drizzle-orm';
import type { PageServerLoad } from './$types';

export const load: PageServerLoad = async ({ params }) => {
	const b = db.select().from(booking).where(eq(booking.id, params.id)).get();

	if (!b) {
		return { valid: false };
	}

	if (b.status !== 'pending') {
		return { valid: true, alreadyHandled: true };
	}

	db.update(booking).set({ status: 'confirmed', updatedAt: Math.floor(Date.now() / 1000) }).where(eq(booking.id, params.id)).run();

	return { valid: true, alreadyHandled: false };
};
