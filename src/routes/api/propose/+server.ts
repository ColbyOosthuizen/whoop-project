import { db } from '$lib/server/db';
import { user, booking } from '$lib/server/db/schema';
import { eq, and, or } from 'drizzle-orm';
import { generateId } from '$lib/server/auth';
import { sendBookingProposal } from '$lib/server/email';
import type { RequestHandler } from './$types';
import { json } from '@sveltejs/kit';

export const POST: RequestHandler = async ({ request, locals }) => {
	if (!locals.user) return json({ error: 'Unauthorized' }, { status: 401 });

	const { startDate, startTime, endTime, note, category } = await request.json();

	if (!startDate || !startTime || !endTime) {
		return json({ error: 'Date and time required' }, { status: 400 });
	}

	// Find partner
	const allUsers = db.select().from(user).all();
	const partner = allUsers.find(u => u.id !== locals.user!.id);
	if (!partner) return json({ error: 'No partner found' }, { status: 400 });

	// Parse times
	const [startH, startM] = startTime.split(':').map(Number);
	const [endH, endM] = endTime.split(':').map(Number);
	const startDateObj = new Date(startDate);
	const startUtc = new Date(Date.UTC(startDateObj.getFullYear(), startDateObj.getMonth(), startDateObj.getDate(), startH, startM)).getTime() / 1000;
	const endUtc = new Date(Date.UTC(startDateObj.getFullYear(), startDateObj.getMonth(), startDateObj.getDate(), endH, endM)).getTime() / 1000;

	const id = generateId();
	const now = Math.floor(Date.now() / 1000);

	db.insert(booking).values({
		id,
		proposerId: locals.user.id,
		recipientId: partner.id,
		startUtc,
		endUtc,
		note: note || null,
		category: category || null,
		status: 'pending',
		createdAt: now,
		updatedAt: now
	}).run();

	// Send email notification
	await sendBookingProposal(partner, locals.user, id, startUtc * 1000, endUtc * 1000, note);

	return json({ success: true, bookingId: id });
};
