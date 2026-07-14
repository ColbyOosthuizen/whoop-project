<script lang="ts">
	import { page } from '$app/stores';

	let { data } = $props();
	let step = $state(data.isInvited ? 2 : 1);
	let name = $state('');
	let email = $state('');
	let password = $state('');
	let timezone = $state('Australia/Brisbane');
	let error = $state('');
	let loading = $state(false);

	const timezones = [
		'Australia/Brisbane', 'Australia/Sydney', 'Australia/Melbourne',
		'Australia/Perth', 'Australia/Adelaide', 'Pacific/Auckland',
		'Europe/Madrid', 'Europe/London', 'Europe/Paris', 'Europe/Berlin',
		'America/New_York', 'America/Chicago', 'America/Denver', 'America/Los_Angeles',
		'Asia/Singapore', 'Asia/Tokyo', 'Asia/Shanghai', 'Asia/Kolkata'
	];

	async function submit(e: SubmitEvent) {
		e.preventDefault();
		loading = true;
		error = '';
		const resp = await fetch('/api/setup', {
			method: 'POST',
			headers: { 'Content-Type': 'application/json' },
			body: JSON.stringify({
				step,
				name, email, password, timezone,
				code: data.inviteCode
			})
		});
		const result = await resp.json();
		if (resp.ok) {
			if (step === 1) {
				// Account created — redirect to login or show invite panel
				window.location.href = '/login';
			} else {
				window.location.href = '/login';
			}
		} else {
			error = result.error || 'Something went wrong';
		}
		loading = false;
	}
</script>

<svelte:head><title>Setup — Book a Lover</title></svelte:head>

<div class="setup-page fade-in">
	<div class="setup-card neon-card">
		<div class="setup-header">
			<svg width="32" height="32" viewBox="0 0 24 24" fill="none">
				<polyline points="2,12 5,12 7,4 10,20 13,8 16,16 19,12 22,12"
					stroke="#ff2e63" stroke-width="2" fill="none" />
			</svg>
			<h1>{data.isInvited ? 'Join your person' : 'Claim your heart'}</h1>
			<p class="setup-sub">{data.isInvited ? 'Heart 02 · Create your account' : 'Heart 01 · Be the first'}</p>
		</div>

		{#if data.setupComplete}
			<p class="done-text">All set! You can log in now.</p>
			<a href="/login" class="btn-primary" style="display:block;text-align:center;">Log in</a>
		{:else}
			<form onsubmit={submit}>
				<label>
					Name
					<input type="text" bind:value={name} required placeholder="Your name" />
				</label>
				<label>
					Email
					<input type="email" bind:value={email} required placeholder="your@email.com" />
				</label>
				<label>
					Password
					<input type="password" bind:value={password} required placeholder="Min 8 characters" minlength={8} />
				</label>
				<label>
					Timezone
					<select bind:value={timezone}>
						{#each timezones as tz}
							<option value={tz}>{tz}</option>
						{/each}
					</select>
				</label>
				{#if error}
					<p class="error">{error}</p>
				{/if}
				<button type="submit" class="btn-primary" style="width:100%;margin-top:8px;" disabled={loading}>
					{loading ? 'Creating...' : (data.isInvited ? 'Join 💕' : 'Create account')}
				</button>
			</form>
		{/if}
	</div>
</div>

<style>
	.setup-page { display: flex; justify-content: center; align-items: center; min-height: 80vh; padding: 24px; }
	.setup-card { width: 100%; max-width: 400px; padding: 32px; }
	.setup-header { text-align: center; margin-bottom: 24px; }
	.setup-header h1 { font-size: 20px; margin: 8px 0 0; }
	.setup-sub { color: var(--text-dim); font-size: 13px; margin: 4px 0 0; }
	.setup-card label { display: block; margin-bottom: 16px; font-size: 13px; color: var(--text-dim); }
	.error { color: #ff2e63; font-size: 13px; text-align: center; }
	.done-text { text-align: center; color: var(--cyan); margin-bottom: 16px; }
</style>
