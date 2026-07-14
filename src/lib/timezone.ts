// Timezone helpers — DST-safe wall-clock ↔ UTC conversion
import { Temporal } from '@js-temporal/polyfill';

export function toUTC(isoString: string, timezone: string): Date {
	const zoned = Temporal.Instant.from(isoString).toZonedDateTimeISO(timezone);
	return new Date(zoned.epochMilliseconds);
}

export function formatInTimezone(utcMs: number, timezone: string, options: Intl.DateTimeFormatOptions = {}): string {
	const date = new Date(utcMs);
	return date.toLocaleString('en-US', {
		timeZone: timezone,
		timeZoneName: 'short',
		hour12: true,
		...options
	});
}

export function getTimeZoneAbbr(utcMs: number, timezone: string): string {
	const date = new Date(utcMs);
	return date.toLocaleString('en-US', { timeZone: timezone, timeZoneName: 'short' }).split(' ').pop() || '';
}

export function toLocalTime(utcMs: number, timezone: string): { hour: number; minute: number; day: number; month: number; year: number } {
	const date = new Date(utcMs);
	const local = date.toLocaleString('en-US', { timeZone: timezone });
	const d = new Date(local);
	return {
		hour: d.getHours(),
		minute: d.getMinutes(),
		day: d.getDate(),
		month: d.getMonth() + 1,
		year: d.getFullYear()
	};
}
