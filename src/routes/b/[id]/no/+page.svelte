<script lang="ts">
	let { data } = $props();
</script>

<svelte:head><title>Declined 💔 — Book a Lover</title></svelte:head>

<div class="response-page fade-in">
	<div class="response-card neon-card">
		{#if data.valid}
			{#if data.alreadyHandled}
				<svg width="48" height="48" viewBox="0 0 24 24" fill="none">
					<circle cx="12" cy="12" r="10" stroke="#8a8099" stroke-width="2"/>
					<path d="M8 12l3 3 5-5" stroke="#8a8099" stroke-width="2" stroke-linecap="round"/>
				</svg>
				<h1>Already handled</h1>
				<p>This booking has already been responded to.</p>
			{:else}
				<svg width="48" height="48" viewBox="0 0 24 24" fill="none">
					<path d="M12 21.35l-1.45-1.32C5.4 15.36 2 12.28 2 8.5 2 5.42 4.42 3 7.5 3c1.74 0 3.41.81 4.5 2.09C13.09 3.81 14.76 3 16.5 3 19.58 3 22 5.42 22 8.5c0 3.78-3.4 6.86-8.55 11.54L12 21.35z"
						fill="#8a8099"/>
				</svg>
				<h1>Maybe next time 💔</h1>
				<p>They've been notified. No hard feelings.</p>
			{/if}
		{:else}
			<svg width="48" height="48" viewBox="0 0 24 24" fill="none">
				<circle cx="12" cy="12" r="10" stroke="#ff2e63" stroke-width="2"/>
				<path d="M15 9l-6 6M9 9l6 6" stroke="#ff2e63" stroke-width="2" stroke-linecap="round"/>
			</svg>
			<h1>Invalid link</h1>
			<p>This booking link doesn't seem to work anymore.</p>
		{/if}
		<a href="/" class="btn-primary" style="display:inline-block;margin-top:16px;">Go to Dashboard</a>
	</div>
</div>

<style>
	.response-page { display: flex; justify-content: center; align-items: center; min-height: 80vh; padding: 24px; }
	.response-card { text-align: center; max-width: 400px; padding: 48px; }
	.response-card h1 { font-size: 24px; margin: 16px 0 8px; }
	.response-card p { color: var(--text-dim); margin: 0; }
</style>
