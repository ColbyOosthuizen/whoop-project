<script lang="ts">
	import { page } from '$app/stores';
	import '../app.css';

	let { children } = $props();
</script>

<svelte:head>
	<title>Book a Lover</title>
	<meta name="description" content="two hearts · one timeline" />
	<meta name="theme-color" content="#06030c" />
</svelte:head>

<div class="app">
	<nav class="nav">
		<a href="/" class="logo">
			<svg width="24" height="24" viewBox="0 0 24 24" fill="none" class="ekg-icon">
				<polyline points="0,12 4,12 6,4 9,20 12,8 15,16 18,12 24,12"
					stroke="#ff2e63" stroke-width="2" fill="none" />
			</svg>
			<span class="wordmark">Book a Lover</span>
		</a>
		<div class="nav-links">
			{#if $page.data?.user}
				<a href="/questions" class="nav-link">Questions</a>
				<a href="/logout" class="nav-link">Log out</a>
			{/if}
		</div>
	</nav>

	<main>
		{@render children()}
	</main>
</div>

<style>
	.app {
		min-height: 100vh;
		background: #06030c;
		color: #e0d8e6;
		font-family: 'Space Grotesk', sans-serif;
	}
	.nav {
		display: flex;
		align-items: center;
		justify-content: space-between;
		padding: 12px 24px;
		border-bottom: 1px solid rgba(255, 46, 99, 0.15);
		background: rgba(6, 3, 12, 0.8);
		backdrop-filter: blur(12px);
		position: sticky;
		top: 0;
		z-index: 100;
	}
	.logo {
		display: flex;
		align-items: center;
		gap: 8px;
		text-decoration: none;
		color: #e0d8e6;
	}
	.wordmark {
		font-family: 'Orbitron', sans-serif;
		font-size: 18px;
		background: linear-gradient(135deg, #ff2e63, #00e5ff);
		-webkit-background-clip: text;
		-webkit-text-fill-color: transparent;
		background-clip: text;
	}
	.nav-links {
		display: flex;
		gap: 16px;
		align-items: center;
	}
	.nav-link {
		color: #8a8099;
		text-decoration: none;
		font-size: 14px;
		transition: color 0.2s;
	}
	.nav-link:hover {
		color: #ff2e63;
	}
	.ekg-icon {
		animation: pulse 2s ease-in-out infinite;
	}
	@keyframes pulse {
		0%, 100% { opacity: 0.6; }
		50% { opacity: 1; }
	}
</style>
