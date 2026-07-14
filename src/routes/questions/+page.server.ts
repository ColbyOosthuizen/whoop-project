import { db } from '$lib/server/db';
import { user, question } from '$lib/server/db/schema';
import { eq, and, or, isNull } from 'drizzle-orm';
import type { PageServerLoad } from './$types';

export const load: PageServerLoad = async ({ locals }) => {
	if (!locals.user) {
		return { user: null, questions: [], partnerName: null, partnerId: null };
	}

	const allUsers = db.select().from(user).all();
	const partner = allUsers.find(u => u.id !== locals.user!.id);

	// Get all questions between these two
	const questions = db.select().from(question).where(
		or(eq(question.authorId, locals.user.id), eq(question.recipientId, locals.user.id))
	).orderBy(question.createdAt).all();

	return {
		user: locals.user,
		partnerName: partner?.name || null,
		partnerId: partner?.id || null,
		questions
	};
};
