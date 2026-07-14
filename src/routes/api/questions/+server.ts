import { db } from '$lib/server/db';
import { question } from '$lib/server/db/schema';
import { eq, and, or, isNull, isNotNull } from 'drizzle-orm';
import { generateId } from '$lib/server/auth';
import type { RequestHandler } from './$types';
import { json } from '@sveltejs/kit';

export const GET: RequestHandler = async ({ locals, url }) => {
	if (!locals.user) return json({ error: 'Unauthorized' }, { status: 401 });

	const filter = url.searchParams.get('filter') || 'all';

	let questions;
	if (filter === 'mine') {
		questions = db.select().from(question).where(eq(question.authorId, locals.user.id)).all();
	} else if (filter === 'for-me') {
		questions = db.select().from(question).where(eq(question.recipientId, locals.user.id)).all();
	} else if (filter === 'unanswered') {
		questions = db.select().from(question).where(
			and(eq(question.recipientId, locals.user.id), isNull(question.answer))
		).all();
	} else {
		questions = db.select().from(question).where(
			or(eq(question.authorId, locals.user.id), eq(question.recipientId, locals.user.id))
		).all();
	}

	return json(questions);
};

export const POST: RequestHandler = async ({ request, locals }) => {
	if (!locals.user) return json({ error: 'Unauthorized' }, { status: 401 });

	const { action, questionId, questionText, answer } = await request.json();

	if (action === 'ask') {
		// Find partner
		const { user: userTable } = await import('$lib/server/db/schema');
		const allUsers = db.select().from(userTable).all();
		const partner = allUsers.find((u: any) => u.id !== locals.user!.id);
		if (!partner) return json({ error: 'No partner found' }, { status: 400 });

		const id = generateId();
		db.insert(question).values({
			id,
			authorId: locals.user.id,
			recipientId: partner.id,
			question: questionText,
			createdAt: Math.floor(Date.now() / 1000)
		}).run();

		return json({ success: true, id });
	}

	if (action === 'answer') {
		const q = db.select().from(question).where(eq(question.id, questionId)).get();
		if (!q) return json({ error: 'Question not found' }, { status: 404 });
		if (q.recipientId !== locals.user.id) return json({ error: 'Not your question to answer' }, { status: 403 });

		db.update(question).set({ answer, answeredAt: Math.floor(Date.now() / 1000) }).where(eq(question.id, questionId)).run();
		return json({ success: true });
	}

	return json({ error: 'Unknown action' }, { status: 400 });
};
