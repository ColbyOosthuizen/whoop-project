<script lang="ts">
	import { browser } from '$app/environment';
	import QuestionAnswer from '$lib/components/QuestionAnswer.svelte';

	let { data } = $props();

	let activeTab = $state<string>('unanswered');
	let newQuestion = $state('');
	let asking = $state(false);
	let questions = $state(data.questions || []);
	let error = $state('');

	const promptIdeas = [
		"What's one thing you've been thinking about lately?",
		"What's your favourite memory of us?",
		"If we could go anywhere tomorrow, where would it be?",
		"What's something you want to try together?",
		"What was the highlight of your week?",
		"What's a song that reminds you of me?",
		"What's something you're grateful for today?",
		"If you had a free day just for us, what would we do?",
		"What's a small thing I do that you love?",
		"What's been on your mind that you haven't said out loud?"
	];

	function getFilteredQuestions() {
		if (activeTab === 'unanswered') {
			return questions.filter(q => !q.answer && q.recipientId === data.user?.id);
		}
		if (activeTab === 'mine') {
			return questions.filter(q => q.authorId === data.user?.id);
		}
		if (activeTab === 'answered') {
			return questions.filter(q => q.answer);
		}
		return questions;
	}

	async function askQuestion() {
		if (!newQuestion.trim()) return;
		asking = true;
		error = '';
		const resp = await fetch('/api/questions', {
			method: 'POST',
			headers: { 'Content-Type': 'application/json' },
			body: JSON.stringify({ action: 'ask', questionText: newQuestion.trim() })
		});
		if (resp.ok) {
			const result = await resp.json();
			questions.unshift({
				id: result.id,
				authorId: data.user?.id,
				recipientId: data.partnerId,
				question: newQuestion.trim(),
				answer: null,
				answeredAt: null,
				createdAt: Math.floor(Date.now() / 1000)
			});
			newQuestion = '';
			activeTab = 'mine';
		} else {
			const err = await resp.json();
			error = err.error || 'Failed to send';
		}
		asking = false;
	}

	async function handleAnswer(id: string, answerText: string) {
		const resp = await fetch('/api/questions', {
			method: 'POST',
			headers: { 'Content-Type': 'application/json' },
			body: JSON.stringify({ action: 'answer', questionId: id, answer: answerText })
		});
		if (resp.ok) {
			const q = questions.find(q => q.id === id);
			if (q) {
				q.answer = answerText;
				q.answeredAt = Math.floor(Date.now() / 1000);
			}
		}
	}

	function fillPrompt() {
		const unused = promptIdeas.filter(p => !questions.some(q => q.question === p));
		if (unused.length > 0) {
			newQuestion = unused[Math.floor(Math.random() * unused.length)];
		} else {
			newQuestion = promptIdeas[Math.floor(Math.random() * promptIdeas.length)];
		}
	}
</script>

<svelte:head><title>Questions — Book a Lover</title></svelte:head>

<div class="questions-page fade-in">
	<div class="page-header">
		<h1>Questions 💭</h1>
		<p class="subtitle">Get to know each other deeper</p>
	</div>

	<div class="ask-card neon-card">
		<textarea bind:value={newQuestion} placeholder="Ask your person anything..." rows="2"></textarea>
		<div class="ask-actions">
			<button onclick={fillPrompt} class="btn-secondary" style="font-size:12px;">🎲 Random prompt</button>
			<button onclick={askQuestion} class="btn-primary" disabled={asking || !newQuestion.trim()}>
				{asking ? 'Sending...' : '💌 Ask'}
			</button>
		</div>
		{#if error}<p class="error">{error}</p>{/if}
	</div>

	<div class="prompts">
		{#each promptIdeas.slice(0, 5) as idea}
			<button onclick={() => newQuestion = idea} class="prompt-chip">{idea}</button>
		{/each}
	</div>

	<div class="tabs">
		<button class="tab" class:active={activeTab === 'unanswered'} onclick={() => activeTab = 'unanswered'}>
			To answer
		</button>
		<button class="tab" class:active={activeTab === 'mine'} onclick={() => activeTab = 'mine'}>
			Asked by me
		</button>
		<button class="tab" class:active={activeTab === 'answered'} onclick={() => activeTab = 'answered'}>
			Answered
		</button>
	</div>

	<div class="question-list">
		{#each getFilteredQuestions() as q}
			<div class="question-card neon-card">
				<div class="q-meta">
					<span class="q-author">{q.authorId === data.user?.id ? 'You asked' : `${data.partnerName || 'They'} asked`}</span>
					<span class="q-date">{new Date(q.createdAt * 1000).toLocaleDateString()}</span>
				</div>
				<p class="q-text">"{q.question}"</p>
				{#if q.answer}
					<div class="q-answer">
						<span class="q-answer-label">Answer:</span>
						<p>{q.answer}</p>
					</div>
				{:else if q.recipientId === data.user?.id}
					<QuestionAnswer qid={q.id} onanswer={handleAnswer} />
				{:else}
					<p class="q-waiting">Waiting for their answer...</p>
				{/if}
			</div>
		{/each}
		{#if getFilteredQuestions().length === 0}
			<p class="empty">Nothing here yet. Ask something! 💕</p>
		{/if}
	</div>
</div>

<style>
	.questions-page { max-width: 640px; margin: 0 auto; padding: 24px; }
	.page-header { margin-bottom: 24px; }
	.page-header h1 { margin: 0; font-size: 24px; }
	.subtitle { color: var(--text-dim); font-size: 14px; margin: 4px 0 0; }
	.ask-card { margin-bottom: 16px; }
	.ask-card textarea { margin-bottom: 8px; }
	.ask-actions { display: flex; justify-content: space-between; align-items: center; gap: 8px; }
	.error { color: #ff2e63; font-size: 13px; text-align: center; margin: 8px 0 0; }
	.prompts { display: flex; flex-wrap: wrap; gap: 6px; margin-bottom: 24px; }
	.prompt-chip { font-size: 11px; padding: 6px 12px; background: rgba(255,46,99,0.08); color: var(--rose); border: 1px solid rgba(255,46,99,0.15); border-radius: 20px; cursor: pointer; transition: all 0.2s; }
	.prompt-chip:hover { background: rgba(255,46,99,0.15); }
	.tabs { display: flex; gap: 4px; margin-bottom: 16px; background: rgba(255,255,255,0.03); border-radius: 8px; padding: 4px; }
	.tab { flex: 1; padding: 8px; text-align: center; border: none; background: transparent; color: var(--text-dim); font-size: 13px; cursor: pointer; border-radius: 6px; transition: all 0.2s; font-family: 'Space Grotesk', sans-serif; }
	.tab.active { background: rgba(255,46,99,0.15); color: var(--rose); }
	.question-list { display: flex; flex-direction: column; gap: 8px; }
	.q-meta { display: flex; justify-content: space-between; font-size: 12px; margin-bottom: 4px; }
	.q-author { color: var(--cyan); }
	.q-date { color: var(--text-dim); }
	.q-text { font-size: 15px; margin: 4px 0 8px; font-style: italic; line-height: 1.4; }
	.q-answer { background: rgba(0,229,255,0.05); border-radius: 8px; padding: 8px 12px; margin-top: 4px; }
	.q-answer-label { font-size: 11px; color: var(--cyan); text-transform: uppercase; letter-spacing: 0.5px; display: block; margin-bottom: 2px; }
	.q-answer p { margin: 0; font-size: 14px; }
	.q-waiting { font-size: 12px; color: var(--text-dim); font-style: italic; }
	.empty { text-align: center; color: var(--text-dim); padding: 32px; }
</style>
