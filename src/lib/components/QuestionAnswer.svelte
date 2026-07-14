<script lang="ts">
	let { qid, onanswer }: { qid: string; onanswer: (id: string, text: string) => void } = $props();
	let answer = $state('');
	async function submit() {
		if (!answer.trim()) return;
		await onanswer(qid, answer.trim());
		answer = '';
	}
</script>

<div class="q-answer-form">
	<input bind:value={answer} placeholder="Type your answer..." />
	<button onclick={submit} class="btn-primary" style="font-size:12px;padding:6px 12px;">Reply</button>
</div>

<style>
	.q-answer-form { display: flex; gap: 8px; margin-top: 8px; }
	input { flex: 1; }
</style>
