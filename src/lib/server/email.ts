import nodemailer from 'nodemailer';
import { SMTP_HOST, SMTP_PORT, SMTP_USER, SMTP_PASS, EMAIL_FROM } from '$env/static/private';
import type { User } from './db/schema';

let transporter: nodemailer.Transporter | null = null;

function getTransporter() {
	if (!transporter) {
		const port = parseInt(SMTP_PORT || '587');
		transporter = nodemailer.createTransport({
			host: SMTP_HOST || 'smtp.sendgrid.net',
			port,
			secure: port === 465,
			auth: {
				user: SMTP_USER || 'apikey',
				pass: SMTP_PASS
			}
		});
	}
	return transporter;
}

export async function sendBookingProposal(
	recipient: User,
	proposer: User,
	bookingId: string,
	startUtc: number,
	endUtc: number,
	note?: string | null
) {
	try {
		const startDate = new Date(startUtc).toLocaleString('en-US', {
			timeZone: recipient.timezone,
			weekday: 'long',
			year: 'numeric',
			month: 'long',
			day: 'numeric',
			hour: 'numeric',
			minute: 'numeric',
			timeZoneName: 'short'
		});
		const endDate = new Date(endUtc).toLocaleString('en-US', {
			timeZone: recipient.timezone,
			hour: 'numeric',
			minute: 'numeric',
			timeZoneName: 'short'
		});

		const appUrl = process.env.APP_URL || 'https://170-64-183-66.sslip.io';
		const yesLink = `${appUrl}/b/${bookingId}/yes`;
		const noLink = `${appUrl}/b/${bookingId}/no`;

		const subject = `💌 ${proposer.name} wants to book you!`;
		const text = `${proposer.name} has proposed a date:\n\n📅 ${startDate} – ${endDate}\n${note ? `📝 "${note}"\n\n` : '\n'}Will you join them?\n\n💚 Yes → ${yesLink}\n💔 No → ${noLink}`;
		const html = `
			<div style="font-family:sans-serif;max-width:480px;margin:0 auto;padding:20px;background:#06030c;color:#e0d8e6;border-radius:12px;border:1px solid rgba(255,46,99,0.3);">
				<div style="text-align:center;font-size:24px;margin-bottom:16px;">💌</div>
				<h2 style="color:#ff2e63;margin:0 0 4px;">${proposer.name} wants to book you!</h2>
				<p style="color:#8a8099;margin:0 0 20px;">A new date proposal has arrived</p>
				<div style="background:rgba(255,46,99,0.08);border-radius:8px;padding:16px;margin-bottom:20px;">
					<p style="margin:0 0 8px;color:#c0b8cc;"><strong>📅 ${startDate} – ${endDate}</strong></p>
					${note ? `<p style="margin:0;color:#a098b0;">"${note}"</p>` : ''}
				</div>
				<div style="display:flex;gap:12px;">
					<a href="${yesLink}" style="flex:1;display:block;text-align:center;padding:12px;border-radius:8px;background:linear-gradient(135deg,#ff2e63,#ff6b8a);color:#fff;text-decoration:none;font-weight:600;">💚 Yes!</a>
					<a href="${noLink}" style="flex:1;display:block;text-align:center;padding:12px;border-radius:8px;background:rgba(255,255,255,0.08);color:#8a8099;text-decoration:none;font-weight:600;">💔 Not this time</a>
				</div>
			</div>
		`;

		const transporter = getTransporter();
		await transporter.sendMail({
			from: EMAIL_FROM,
			to: recipient.email,
			subject,
			text,
			html
		});
	} catch (e) {
		console.error('Failed to send email:', e);
	}
}

export async function sendBookingConfirmation(
	user1: User,
	user2: User,
	startUtc: number,
	endUtc: number,
	note?: string | null
) {
	try {
		const startDate = new Date(startUtc).toLocaleString('en-US', {
			timeZone: user1.timezone,
			weekday: 'long',
			year: 'numeric',
			month: 'long',
			day: 'numeric',
			hour: 'numeric',
			minute: 'numeric',
			timeZoneName: 'short'
		});

		const subject = `✅ Booked! You and ${user2.name} have a date 💕`;

		const transporter = getTransporter();
		await transporter.sendMail({
			from: EMAIL_FROM,
			to: user1.email,
			subject,
			text: `It's settled! You and ${user2.name} are booked for:\n\n📅 ${startDate}\n${note ? `📝 "${note}"\n` : ''}\nSee you there 💚`,
			html: `<div style="font-family:sans-serif;max-width:480px;margin:0 auto;padding:20px;background:#06030c;color:#e0d8e6;border-radius:12px;border:1px solid rgba(0,229,255,0.3);">
				<h2 style="color:#00e5ff;text-align:center;">✅ Booked!</h2>
				<p style="text-align:center;color:#c0b8cc;">You and <strong>${user2.name}</strong> have a date 💕</p>
				<div style="background:rgba(0,229,255,0.08);border-radius:8px;padding:16px;margin:16px 0;">
					<p style="margin:0;text-align:center;"><strong>📅 ${startDate}</strong></p>
					${note ? `<p style="margin:8px 0 0;text-align:center;color:#a098b0;">"${note}"</p>` : ''}
				</div>
			</div>`
		});
	} catch (e) {
		console.error('Failed to send confirmation email:', e);
	}
}
