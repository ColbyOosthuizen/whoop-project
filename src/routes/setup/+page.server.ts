import { db } from '$lib/server/db';
import { user } from '$lib/server/db/schema';
import { eq, count } from 'drizzle-orm';
import type { PageServerLoad } from './$types';

export const load: PageServerLoad = async ({ locals, url }) => {
	if (locals.user) {
		const { redirect } = await import('@sveltejs/kit');
		throw redirect(302, '/');
	}

	const userCount = (db.select({ count: count() }).from(user).all()[0]?.count || 0) as number;
	const inviteCode = url.searchParams.get('code');

	return {
		isInvited: !!inviteCode,
		inviteCode,
		setupComplete: userCount >= 2
	};
};
