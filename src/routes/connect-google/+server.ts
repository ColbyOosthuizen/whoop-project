import { redirect } from '@sveltejs/kit';
import { getAuthUrl } from '$lib/server/google';
import type { RequestHandler } from './$types';

export const GET: RequestHandler = async ({ locals }) => {
	if (!locals.user) throw redirect(302, '/login');

	const authUrl = getAuthUrl(locals.user.id);
	throw redirect(302, authUrl);
};
