import { db } from '$lib/server/db';
import { user, booking } from '$lib/server/db/schema';
import { eq, and, not } from 'drizzle-orm';
import { generateId } from '$lib/server/auth';
import { sendBookingProposal, sendBookingConfirmation } from '$lib/server/email';
import { createCalendarEvent, deleteCalendarEvent } from '$lib/server/google';
import type { RequestHandler } from './$types';
import { json } from '@sveltejs/kit';

export const POST: RequestHandler = async ({ request, locals }) => {
	if (!locals.user) return json({ error: 'Unauthorized' }, { status: 401 });

	const { bookingId, action } = await request.json();

	const b = db.select().from(booking).where(eq(booking.id, bookingId)).get();
	if (!b) return json({ error: 'Booking not found' }, { status: 404 });

	if (b.recipientId !== locals.user.id) {
		return json({ error: 'Not your booking to respond to' }, { status: 403 });
	}

	const proposer = db.select().from(user).where(eq(user.id, b.proposerId)).get();
	const recipient = db.select().from(user).where(eq(user.id, b.recipientId)).get();
	if (!proposer || !recipient) return json({ error: 'User not found' }, { status: 404 });

	if (action === 'confirm') {
		db.update(booking).set({ status: 'confirmed', updatedAt: Math.floor(Date.now() / 1000) }).where(eq(booking.id, bookingId)).run();

		// Create calendar events
		const summary = `💕 Date with ${proposer.name}`;
		const desc = b.note ? `"${b.note}"` : undefined;
		if (proposer.googleConnected) {
			const eventId = await createCalendarEvent(proposer.id, summary, b.startUtc * 1000, b.endUtc * 1000, desc);
			if (eventId) db.update(booking).set({ proposerEventId: eventId }).where(eq(booking.id, bookingId)).run();
		}
		if (recipient.googleConnected) {
			const eventId = await createCalendarEvent(recipient.id, summary, b.startUtc * 1000, b.endUtc * 1000, desc);
			if (eventId) db.update(booking).set({ recipientEventId: eventId }).where(eq(booking.id, bookingId)).run();
		}

		await sendBookingConfirmation(proposer, recipient, b.startUtc * 1000, b.endUtc * 1000, b.note);
		await sendBookingConfirmation(recipient, proposer, b.startUtc * 1000, b.endUtc * 1000, b.note);
	} else if (action === 'decline') {
		db.update(booking).set({ status: 'declined', updatedAt: Math.floor(Date.now() / 1000) }).where(eq(booking.id, bookingId)).run();
	}

	return json({ success: true });
};
