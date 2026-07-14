<script lang="ts">
	import { page } from '$app/stores';
	import { enhance } from '$app/forms';
	import { fly } from 'svelte/transition';

	let { data } = $props();
	let showPropose = $state(false);
	let startDate = $state('');
	let startTime = $state('');
	let endTime = $state('');
	let note = $state('');
	let category = $state('');
	let proposing = $state(false);

	const categories = ['Date Night', 'Call', 'Movie', 'Dinner', 'Walk', 'Cosy Night', 'Adventure', 'Surprise'];

	async function propose(event: SubmitEvent) {
		proposing = true;
		const form = event.target as HTMLFormElement;
		const resp = await fetch('/api/propose', {
			method: 'POST',
			headers: { 'Content-Type': 'application/json' },
			body: JSON.stringify({
				startDate, startTime, endTime, note, category
			})
		});
		if (resp.ok) {
			showPropose = false;
			startDate = '';
			startTime = '';
			endTime = '';
			note = '';
			category = '';
			window.location.reload();
		}
		proposing = false;
	}

	async function respond(bookingId: string, action: 'confirm' | 'decline') {
		await fetch(`/api/respond`, {
			method: 'POST',
			headers: { 'Content-Type': 'application/json' },
			body: JSON.stringify({ bookingId, action })
		});
		window.location.reload();
	}

	async function cancel(bookingId: string) {
		await fetch(`/api/cancel`, {
			method: 'POST',
			headers: { 'Content-Type': 'application/json' },
			body: JSON.stringify({ bookingId })
		});
		window.location.reload();
	}

	$effect(() => {
		console.log('Data loaded', data);
	});
</script>

<svelte:head><title>Dashboard — Book a Lover</title></svelte:head>

<div class="dashboard fade-in">
	{#if !data.user}
		<div class="welcome">
			<div class="welcome-card neon-card">
				<svg width="48" height="48" viewBox="0 0 24 24" fill="none">
					<polyline points="2,12 5,12 7,4 10,20 13,8 16,16 19,12 22,12"
						stroke="#ff2e63" stroke-width="2" fill="none" />
				</svg>
				<h1>Book a Lover</h1>
				<p class="tagline">two hearts · one timeline</p>
				<div class="welcome-actions">
					<a href="/login" class="btn-primary">Log in</a>
					<a href="/setup" class="btn-secondary">Create account</a>
				</div>
			</div>
		</div>
	{:else}
		<div class="header-row">
			<div>
				<h1 class="page-title">Your Timeline</h1>
				<p class="page-subtitle">{data.user.name} · {data.partnerName ? `with ${data.partnerName}` : 'waiting for your person...'}</p>
			</div>
			<div class="header-actions">
				<a href="/connect-google" class="btn-secondary">
					{data.googleConnected ? '✓ Calendar' : '🔗 Connect Calendar'}
				</a>
				<button onclick={() => showPropose = true} class="btn-primary">
					+ Propose
				</button>
			</div>
		</div>

		<!-- Pending bookings -->
		{#if data.pendingRequests.length > 0}
			<section class="section">
				<h2 class="section-title">Awaiting your response 💌</h2>
				{#each data.pendingRequests as booking (booking.id)}
					<div class="booking-card neon-card" transition:fly={{ y: 10, duration: 300 }}>
						<div class="booking-info">
							<span class="booking-proposer">{booking.proposerName} wants to see you</span>
							<span class="booking-time">{booking.timeStr}</span>
							{#if booking.note}<span class="booking-note">"{booking.note}"</span>{/if}
							{#if booking.category}<span class="booking-category">{booking.category}</span>{/if}
						</div>
						<div class="booking-actions">
							<button onclick={() => respond(booking.id, 'confirm')} class="btn-primary">💚 Yes</button>
							<button onclick={() => respond(booking.id, 'decline')} class="btn-secondary">💔 No</button>
						</div>
					</div>
				{/each}
			</section>
		{/if}

		<!-- Upcoming bookings -->
		{#if data.upcoming.length > 0}
			<section class="section">
				<h2 class="section-title">Upcoming 💕</h2>
				{#each data.upcoming as booking (booking.id)}
					<div class="booking-card neon-card" transition:fly={{ y: 10, duration: 300 }}>
						<div class="booking-info">
							<span class="booking-proposer">with {booking.partnerName}</span>
							<span class="booking-time">{booking.timeStr}</span>
							{#if booking.note}<span class="booking-note">"{booking.note}"</span>{/if}
							{#if booking.category}<span class="booking-category">{booking.category}</span>{/if}
						</div>
						<div class="booking-actions">
							<button onclick={() => cancel(booking.id)} class="btn-secondary">
								{booking.isProposer ? 'Withdraw' : 'Cancel'}
							</button>
						</div>
					</div>
				{/each}
			</section>
		{/if}

		<!-- Free/busy grid -->
		{#if data.freeBusy}
			{@const days = ['Mon','Tue','Wed','Thu','Fri','Sat','Sun']}
			<section class="section">
				<h2 class="section-title">This Week</h2>
				<div class="freebusy-grid">
					{#each days as day}
						<div class="fb-day">
							<span class="fb-label">{day}</span>
							<div class="fb-bar">
								{#each data.freeBusy[day] || [] as block}
									<div class="fb-block" style="top: {block.startPct}%; height: {block.durPct}%; background: {block.isPartner ? 'rgba(255,46,99,0.3)' : block.isMe ? 'rgba(0,229,255,0.3)' : 'rgba(255,255,255,0.08)'};"></div>
								{/each}
							</div>
						</div>
					{/each}
				</div>
			</section>
		{/if}

		<!-- Show invite code if partner hasn't joined -->
		{#if data.inviteCode && !data.partnerName}
			<section class="section">
				<h2 class="section-title">Invite your person</h2>
				<div class="neon-card invite-card">
					<p>Share this link with your partner:</p>
					<div class="invite-code">{data.inviteUrl}</div>
					<button onclick={() => navigator.clipboard.writeText(data.inviteUrl!)} class="btn-secondary">
						📋 Copy link
					</button>
				</div>
			</section>
		{/if}
	{/if}
</div>

<!-- Propose modal -->
{#if showPropose}
	<div class="modal-overlay" onclick={() => showPropose = false} role="presentation">
		<div class="modal neon-card" onclick={(e) => e.stopPropagation()} role="dialog">
			<h2>Propose a date</h2>
			<form onsubmit={propose}>
				<label>Date <input type="date" bind:value={startDate} required /></label>
				<label>From <input type="time" bind:value={startTime} required /></label>
				<label>To <input type="time" bind:value={endTime} required /></label>
				<label>Category
					<select bind:value={category}>
						<option value="">Pick a vibe...</option>
						{#each categories as cat}
							<option value={cat}>{cat}</option>
						{/each}
					</select>
				</label>
				<label>Note <textarea bind:value={note} placeholder="What's the plan?" rows="2"></textarea></label>
				<div class="modal-actions">
					<button type="button" onclick={() => showPropose = false} class="btn-secondary">Cancel</button>
					<button type="submit" class="btn-primary" disabled={proposing}>
						{proposing ? 'Sending...' : '💌 Propose'}
					</button>
				</div>
			</form>
		</div>
	</div>
{/if}

<style>
	.dashboard { max-width: 800px; margin: 0 auto; padding: 24px; }
	.welcome { display: flex; justify-content: center; align-items: center; min-height: 80vh; }
	.welcome-card { text-align: center; max-width: 400px; padding: 48px; }
	.tagline { color: var(--text-dim); font-size: 14px; }
	.welcome-actions { display: flex; gap: 12px; justify-content: center; margin-top: 24px; }
	.header-row { display: flex; justify-content: space-between; align-items: flex-start; margin-bottom: 24px; flex-wrap: wrap; gap: 12px; }
	.page-title { font-size: 24px; margin: 0; }
	.page-subtitle { color: var(--text-dim); font-size: 14px; margin: 4px 0 0; }
	.header-actions { display: flex; gap: 8px; }
	.section { margin-bottom: 32px; }
	.section-title { font-size: 16px; color: var(--text-dim); font-family: 'Space Grotesk', sans-serif; margin: 0 0 12px; text-transform: uppercase; letter-spacing: 1px; }
	.booking-card { display: flex; justify-content: space-between; align-items: center; margin-bottom: 8px; gap: 16px; }
	.booking-info { display: flex; flex-direction: column; gap: 2px; }
	.booking-proposer { font-weight: 600; }
	.booking-time { font-size: 13px; color: var(--text-dim); }
	.booking-note { font-size: 13px; color: var(--text-dim); font-style: italic; }
	.booking-category { font-size: 11px; color: var(--cyan); text-transform: uppercase; letter-spacing: 0.5px; }
	.booking-actions { display: flex; gap: 8px; flex-shrink: 0; }
	.freebusy-grid { display: flex; gap: 8px; }
	.fb-day { flex: 1; text-align: center; }
	.fb-label { font-size: 11px; color: var(--text-dim); display: block; margin-bottom: 4px; }
	.fb-bar { position: relative; height: 200px; background: rgba(255,255,255,0.03); border-radius: 4px; overflow: hidden; }
	.fb-block { position: absolute; left: 2px; right: 2px; border-radius: 2px; }
	.invite-card { text-align: center; }
	.invite-code { font-family: 'Orbitron', sans-serif; font-size: 12px; color: var(--cyan); word-break: break-all; margin: 12px 0; padding: 12px; background: rgba(0,229,255,0.05); border-radius: 8px; }
	.modal-overlay { position: fixed; inset: 0; background: rgba(0,0,0,0.6); display: flex; align-items: center; justify-content: center; z-index: 200; backdrop-filter: blur(4px); }
	.modal { width: 90%; max-width: 420px; }
	.modal label { display: block; margin-bottom: 12px; font-size: 13px; color: var(--text-dim); }
	.modal-actions { display: flex; gap: 8px; justify-content: flex-end; margin-top: 16px; }
	@media (max-width: 600px) {
		.booking-card { flex-direction: column; align-items: flex-start; }
		.header-row { flex-direction: column; }
	}
</style>
