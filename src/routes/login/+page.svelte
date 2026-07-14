<script lang="ts">
	let email = $state('');
	let password = $state('');
	let error = $state('');

	async function login(e: SubmitEvent) {
		e.preventDefault();
		error = '';
		const resp = await fetch('/api/login', {
			method: 'POST',
			headers: { 'Content-Type': 'application/json' },
			body: JSON.stringify({ email, password })
		});
		if (resp.ok) {
			window.location.href = '/';
		} else {
			const data = await resp.json();
			error = data.error || 'Login failed';
		}
	}
</script>

<svelte:head><title>Log in — Book a Lover</title></svelte:head>

<div class="auth-page fade-in">
	<div class="auth-card neon-card">
		<div class="auth-header">
			<svg width="32" height="32" viewBox="0 0 24 24" fill="none">
				<polyline points="2,12 5,12 7,4 10,20 13,8 16,16 19,12 22,12"
					stroke="#ff2e63" stroke-width="2" fill="none" />
			</svg>
			<h1>Welcome back</h1>
		</div>
		<form onsubmit={login}>
			<label>
				Email
				<input type="email" bind:value={email} required placeholder="your@email.com" />
			</label>
			<label>
				Password
				<input type="password" bind:value={password} required placeholder="••••••••" />
			</label>
			{#if error}
				<p class="error">{error}</p>
			{/if}
			<button type="submit" class="btn-primary" style="width:100%;margin-top:8px;">Log in</button>
		</form>
		<p class="auth-footer">
			Don't have an account? <a href="/setup">Create one</a>
		</p>
	</div>
</div>

<style>
	.auth-page { display: flex; justify-content: center; align-items: center; min-height: 80vh; padding: 24px; }
	.auth-card { width: 100%; max-width: 380px; padding: 32px; }
	.auth-header { text-align: center; margin-bottom: 24px; }
	.auth-header h1 { font-size: 20px; margin: 8px 0 0; }
	.auth-card label { display: block; margin-bottom: 16px; font-size: 13px; color: var(--text-dim); }
	.error { color: #ff2e63; font-size: 13px; text-align: center; }
	.auth-footer { text-align: center; margin-top: 16px; font-size: 13px; color: var(--text-dim); }
	.auth-footer a { color: var(--cyan); }
</style>
