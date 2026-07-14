import { validateSessionToken, setSessionTokenCookie, deleteSessionTokenCookie, SESSION_COOKIE_NAME } from '$lib/server/auth';
import type { Handle } from '@sveltejs/kit';

export const handle: Handle = async ({ event, resolve }) => {
	const token = event.cookies.get(SESSION_COOKIE_NAME);
	if (token) {
		const { session, user: u } = await validateSessionToken(token);
		if (session && u) {
			event.locals.user = { id: u.id, name: u.name, email: u.email, timezone: u.timezone };
			event.locals.session = session;
		} else {
			deleteSessionTokenCookie(event);
		}
	}

	return resolve(event);
};
