import { db } from '$lib/server/db';
import { user, booking } from '$lib/server/db/schema';
import { eq, and, or, ne, lt, gt } from 'drizzle-orm';
import type { LayoutServerLoad } from './$types';
import { getFreeBusy } from '$lib/server/google';
import { formatInTimezone } from '$lib/timezone';
import { createHash } from 'node:crypto';

export const load: LayoutServerLoad = async ({ locals }) => {
	if (!locals.user) {
		return { user: null };
	}

	const users = db.select().from(user).all();
	const partner = users.find(u => u.id !== locals.user!.id);
	const currentUser = users.find(u => u.id === locals.user!.id);

	// Partner name
	const partnerName = partner?.name || null;

	// Google connected
	const googleConnected = currentUser?.googleConnected === 1;

	// Pending requests (where current user is recipient)
	const pendingReqs = db.select().from(booking)
		.where(and(
			eq(booking.recipientId, locals.user!.id),
			eq(booking.status, 'pending')
		))
		.all();

	const pendingRequests = pendingReqs.map(b => {
		const proposer = users.find(u => u.id === b.proposerId);
		return {
			id: b.id,
			proposerName: proposer?.name || 'Unknown',
			timeStr: formatInTimezone(b.startUtc * 1000, locals.user!.timezone, {
				weekday: 'short', month: 'short', day: 'numeric',
				hour: 'numeric', minute: '2-digit'
			}),
			note: b.note,
			category: b.category
		};
	});

	// Upcoming bookings (confirmed, where current user is involved)
	const upcoming = db.select().from(booking)
		.where(and(
			or(
				eq(booking.proposerId, locals.user!.id),
				eq(booking.recipientId, locals.user!.id)
			),
			eq(booking.status, 'confirmed'),
			gt(booking.startUtc, Math.floor(Date.now() / 1000))
		))
		.orderBy(booking.startUtc)
		.all();

	const upcomingList = upcoming.map(b => {
		const p = users.find(u => u.id === b.proposerId);
		const r = users.find(u => u.id === b.recipientId);
		const partner = b.proposerId === locals.user!.id ? r : p;
		return {
			id: b.id,
			partnerName: partner?.name || 'Unknown',
			timeStr: formatInTimezone(b.startUtc * 1000, locals.user!.timezone, {
				weekday: 'long', month: 'long', day: 'numeric',
				hour: 'numeric', minute: '2-digit'
			}),
			note: b.note,
			category: b.category,
			isProposer: b.proposerId === locals.user!.id
		};
	});

	// Free/busy
	let freeBusy = null;
	if (googleConnected && partner?.googleConnected === 1) {
		try {
			const now = new Date();
			const weekEnd = new Date(now.getTime() + 7 * 24 * 60 * 60 * 1000);
			const myBusy = await getFreeBusy(locals.user!.id, now, weekEnd);
			const partnerBusy = await getFreeBusy(partner.id, now, weekEnd);
			// Transform to day-based grid
			const days = ['Mon','Tue','Wed','Thu','Fri','Sat','Sun'];
			const grid: Record<string, any[]> = {};
			for (const day of days) {
				grid[day] = [];
			}
			if (myBusy) {
				for (const block of myBusy) {
					const d = new Date(block.start!);
					const dayName = days[d.getDay() === 0 ? 6 : d.getDay() - 1];
					const startPct = (d.getHours() * 60 + d.getMinutes()) / (24 * 60) * 100;
					const endD = new Date(block.end!);
					const durPct = (endD.getTime() - d.getTime()) / (24 * 60 * 60 * 1000) * 100;
					grid[dayName].push({ startPct, durPct, isMe: true, isPartner: false });
				}
			}
			if (partnerBusy) {
				for (const block of partnerBusy) {
					const d = new Date(block.start!);
					const dayName = days[d.getDay() === 0 ? 6 : d.getDay() - 1];
					const startPct = (d.getHours() * 60 + d.getMinutes()) / (24 * 60) * 100;
					const endD = new Date(block.end!);
					const durPct = (endD.getTime() - d.getTime()) / (24 * 60 * 60 * 1000) * 100;
					grid[dayName].push({ startPct, durPct, isMe: false, isPartner: true });
				}
			}
			freeBusy = grid;
		} catch (e) {
			console.error('Free/busy fetch failed:', e);
		}
	}

	// Invite code if partner doesn't exist yet
	let inviteCode = null;
	let inviteUrl = null;
	if (!partner) {
		const hash = createHash('sha256').update(locals.user!.id + (process.env.TOKEN_ENCRYPTION_KEY || 'fallback')).digest('hex');
		inviteCode = hash.substring(0, 10);
		inviteUrl = `${process.env.APP_URL || 'https://170-64-183-66.sslip.io'}/setup?code=${inviteCode}`;
	}

	return {
		user: locals.user,
		partnerName,
		googleConnected,
		pendingRequests,
		upcoming: upcomingList,
		freeBusy,
		inviteCode,
		inviteUrl
	};
};
