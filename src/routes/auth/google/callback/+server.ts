import { handleCallback } from '$lib/server/google';
import { redirect } from '@sveltejs/kit';
import type { RequestHandler } from './$types';

export const GET: RequestHandler = async ({ url }) => {
	const code = url.searchParams.get('code');
	const userId = url.searchParams.get('state');

	if (!code || !userId) {
		throw redirect(302, '/?error=missing_params');
	}

	await handleCallback(code, userId);
	throw redirect(302, '/?connected=google');
};
