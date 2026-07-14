import { db } from '$lib/server/db';
import { booking } from '$lib/server/db/schema';
import { eq, and, or } from 'drizzle-orm';
import { deleteCalendarEvent } from '$lib/server/google';
import type { RequestHandler } from './$types';
import { json } from '@sveltejs/kit';

export const POST: RequestHandler = async ({ request, locals }) => {
	if (!locals.user) return json({ error: 'Unauthorized' }, { status: 401 });

	const { bookingId } = await request.json();

	const b = db.select().from(booking).where(eq(booking.id, bookingId)).get();
	if (!b) return json({ error: 'Booking not found' }, { status: 404 });

	if (b.proposerId !== locals.user.id && b.recipientId !== locals.user.id) {
		return json({ error: 'Not your booking' }, { status: 403 });
	}

	// Delete calendar events if they exist
	if (b.proposerEventId) await deleteCalendarEvent(b.proposerId, b.proposerEventId);
	if (b.recipientEventId) await deleteCalendarEvent(b.recipientId, b.recipientEventId);

	db.update(booking).set({ status: 'cancelled', updatedAt: Math.floor(Date.now() / 1000) }).where(eq(booking.id, bookingId)).run();

	return json({ success: true });
};
