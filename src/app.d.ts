/// <reference types="@sveltejs/kit" />

declare namespace App {
	interface Locals {
		user: {
			id: string;
			name: string;
			email: string;
			timezone: string;
		} | null;
		session: {
			id: string;
			userId: string;
			expiresAt: number;
		} | null;
	}
}
