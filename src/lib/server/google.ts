import { db } from './db';
import { user } from './db/schema';
import { eq } from 'drizzle-orm';
import { google } from 'googleapis';
import { createCipheriv, createDecipheriv, randomBytes } from 'node:crypto';
import { GOOGLE_CLIENT_ID, GOOGLE_CLIENT_SECRET, GOOGLE_REDIRECT_URI, TOKEN_ENCRYPTION_KEY } from '$env/static/private';

const ALGORITHM = 'aes-256-gcm';

function encryptToken(text: string): string {
	const key = Buffer.from(TOKEN_ENCRYPTION_KEY, 'hex');
	const iv = randomBytes(16);
	const cipher = createCipheriv(ALGORITHM, key, iv);
	let encrypted = cipher.update(text, 'utf8', 'hex');
	encrypted += cipher.final('hex');
	return iv.toString('hex') + ':' + encrypted + ':' + cipher.getAuthTag().toString('hex');
}

function decryptToken(encrypted: string): string {
	const parts = encrypted.split(':');
	const iv = Buffer.from(parts[0], 'hex');
	const key = Buffer.from(TOKEN_ENCRYPTION_KEY, 'hex');
	const authTag = Buffer.from(parts[2], 'hex');
	const decipher = createDecipheriv(ALGORITHM, key, iv);
	decipher.setAuthTag(authTag);
	let decrypted = decipher.update(parts[1], 'hex', 'utf8');
	decrypted += decipher.final('utf8');
	return decrypted;
}

function getOAuth2Client() {
	return new google.auth.OAuth2(GOOGLE_CLIENT_ID, GOOGLE_CLIENT_SECRET, GOOGLE_REDIRECT_URI);
}

export function getAuthUrl(userId: string): string {
	const oauth2 = getOAuth2Client();
	return oauth2.generateAuthUrl({
		access_type: 'offline',
		prompt: 'consent',
		scope: ['https://www.googleapis.com/auth/calendar.freebusy', 'https://www.googleapis.com/auth/calendar.events'],
		state: userId
	});
}

export async function handleCallback(code: string, userId: string) {
	const oauth2 = getOAuth2Client();
	const { tokens } = await oauth2.getToken(code);

	const encryptedAccess = encryptToken(tokens.access_token!);
	const encryptedRefresh = tokens.refresh_token ? encryptToken(tokens.refresh_token) : null;

	db.update(user)
		.set({
			googleAccessToken: encryptedAccess,
			googleRefreshToken: encryptedRefresh,
			googleTokenExpiry: tokens.expiry_date ? Math.floor(tokens.expiry_date / 1000) : null,
			googleConnected: 1
		})
		.where(eq(user.id, userId))
		.run();
}

async function getValidClient(userId: string) {
	const u = db.select().from(user).where(eq(user.id, userId)).get();
	if (!u?.googleAccessToken) return null;

	const oauth2 = getOAuth2Client();
	const accessToken = decryptToken(u.googleAccessToken);
	oauth2.setCredentials({ access_token: accessToken });

	// Check if expired and refresh
	if (u.googleTokenExpiry && Date.now() >= u.googleTokenExpiry * 1000 && u.googleRefreshToken) {
		try {
			const refreshToken = decryptToken(u.googleRefreshToken);
			oauth2.setCredentials({ refresh_token: refreshToken });
			const { credentials } = await oauth2.refreshAccessToken();

			const encryptedAccess = encryptToken(credentials.access_token!);
			const encryptedRefresh = credentials.refresh_token ? encryptToken(credentials.refresh_token) : u.googleRefreshToken;

			db.update(user)
				.set({
					googleAccessToken: encryptedAccess,
					googleRefreshToken: encryptedRefresh,
					googleTokenExpiry: credentials.expiry_date ? Math.floor(credentials.expiry_date / 1000) : null
				})
				.where(eq(user.id, userId))
				.run();

			oauth2.setCredentials(credentials);
		} catch (e) {
			console.error('Failed to refresh token:', e);
			return null;
		}
	}

	return oauth2;
}

export async function getFreeBusy(userId: string, timeMin: Date, timeMax: Date) {
	const oauth2 = await getValidClient(userId);
	if (!oauth2) return null;

	const calendar = google.calendar({ version: 'v3', auth: oauth2 });
	const res = await calendar.freebusy.query({
		requestBody: {
			timeMin: timeMin.toISOString(),
			timeMax: timeMax.toISOString(),
			items: [{ id: 'primary' }]
		}
	});

	return res.data.calendars?.primary?.busy || [];
}

export async function createCalendarEvent(userId: string, summary: string, startUtc: number, endUtc: number, description?: string) {
	const oauth2 = await getValidClient(userId);
	if (!oauth2) return null;

	const calendar = google.calendar({ version: 'v3', auth: oauth2 });
	const res = await calendar.events.insert({
		calendarId: 'primary',
		requestBody: {
			summary,
			description,
			start: { dateTime: new Date(startUtc).toISOString(), timeZone: 'UTC' },
			end: { dateTime: new Date(endUtc).toISOString(), timeZone: 'UTC' }
		}
	});

	return res.data.id || null;
}

export async function deleteCalendarEvent(userId: string, eventId: string) {
	const oauth2 = await getValidClient(userId);
	if (!oauth2) return;

	const calendar = google.calendar({ version: 'v3', auth: oauth2 });
	await calendar.events.delete({ calendarId: 'primary', eventId });
}
