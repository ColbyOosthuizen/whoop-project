import { redirect } from '@sveltejs/kit';
import type { RequestHandler } from './$types';
import { deleteSessionTokenCookie } from '$lib/server/auth';

export const GET: RequestHandler = async ({ cookies }) => {
	deleteSessionTokenCookie({ cookies });
	throw redirect(302, '/login');
};
