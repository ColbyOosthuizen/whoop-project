import { db } from './db';
import { user, session } from './db/schema';
import { eq } from 'drizzle-orm';
import { scryptSync, timingSafeEqual, randomBytes } from 'node:crypto';
import { encodeHexLowerCase, encodeBase32LowerCaseNoPadding } from '@oslojs/encoding';
import { sha256 } from '@oslojs/crypto/sha2';

export const SESSION_COOKIE_NAME = 'session';

export function generateId(len = 20): string {
	const bytes = randomBytes(len);
	return encodeBase32LowerCaseNoPadding(bytes);
}

export function generateSessionToken(): string {
	return encodeHexLowerCase(randomBytes(32));
}

export function hashPassword(password: string): string {
	const salt = randomBytes(16);
	const derivedKey = scryptSync(password, salt, 64, { N: 16384, r: 16, p: 1 });
	return salt.toString('hex') + ':' + derivedKey.toString('hex');
}

export function verifyPassword(password: string, hash: string): boolean {
	const [saltHex, keyHex] = hash.split(':');
	const salt = Buffer.from(saltHex, 'hex');
	const key = Buffer.from(keyHex, 'hex');
	const derivedKey = scryptSync(password, salt, 64, { N: 16384, r: 16, p: 1 });
	return timingSafeEqual(key, derivedKey);
}

export async function createSession(userId: string): Promise<{ id: string; token: string; expiresAt: number }> {
	const token = generateSessionToken();
	const id = generateId(24);
	const expiresAt = Math.floor(Date.now() / 1000) + 60 * 60 * 24 * 30; // 30 days

	db.insert(session).values({ id, userId, expiresAt }).run();

	return { id, token: token, expiresAt };
}

export async function validateSessionToken(token: string) {
	const sessionId = await getSessionIdFromToken(token);
	if (!sessionId) return { session: null, user: null };

	const result = db.select().from(session).innerJoin(user, eq(session.userId, user.id)).where(eq(session.id, sessionId)).get();
	if (!result) return { session: null, user: null };

	const s = result.session;
	const u = result.user;

	if (Date.now() >= s.expiresAt * 1000) {
		db.delete(session).where(eq(session.id, s.id)).run();
		return { session: null, user: null };
	}

	// Extend session if within 15 days of expiry
	if (Date.now() >= (s.expiresAt - 15 * 24 * 60 * 60) * 1000) {
		s.expiresAt = Math.floor(Date.now() / 1000) + 60 * 60 * 24 * 30;
		db.update(session).set({ expiresAt: s.expiresAt }).where(eq(session.id, s.id)).run();
	}

	return { session: s, user: u };
}

function getSessionIdFromToken(token: string): string {
	// Session token contains the session id
	return token; // Simplified — in production, use proper encoding
}

export function setSessionTokenCookie(event: any, token: string, expiresAt: number): void {
	event.cookies.set(SESSION_COOKIE_NAME, token, {
		httpOnly: true,
		sameSite: 'lax',
		secure: true,
		path: '/',
		maxAge: expiresAt - Math.floor(Date.now() / 1000)
	});
}

export function deleteSessionTokenCookie(event: any): void {
	event.cookies.delete(SESSION_COOKIE_NAME, { path: '/' });
}
