<script lang="ts">
	import { Badge } from '$lib/components/ui/badge/index.js';
	import { Button } from '$lib/components/ui/button/index.js';
	import { formatAudioTime } from '$features/listening/presentation/models/listening-player.model';
	import { Clock, Lock, Play, Volume2 } from '@lucide/svelte';

	interface Props {
		questionKey: string;
		audioUrls: string[];
		pauseSeconds: number;
		isLastQuestion: boolean;
		onAutoAdvance: () => void;
	}

	let { questionKey, audioUrls, pauseSeconds, isLastQuestion, onAutoAdvance }: Props = $props();

	type StrictPhase = 'ready' | 'playing' | 'answer_pause' | 'completed';

	let audioEl = $state<HTMLAudioElement | null>(null);
	let phase = $state<StrictPhase>('ready');
	let trackIndex = $state(0);
	let currentTime = $state(0);
	let duration = $state(0);
	let pauseRemaining = $state(0);
	let autoplayBlocked = $state(false);
	let playbackError = $state('');

	const validUrls = $derived(audioUrls.filter((u) => Boolean(u)));
	const currentSrc = $derived(validUrls[trackIndex] ?? '');
	const progressPercent = $derived(
		duration > 0 ? Math.min(100, Math.max(0, (currentTime / duration) * 100)) : 0
	);

	let pauseTimer: ReturnType<typeof setInterval> | null = null;
	let lastQuestionKey = $state('');

	function clearPauseTimer() {
		if (pauseTimer !== null) {
			clearInterval(pauseTimer);
			pauseTimer = null;
		}
	}

	function startAnswerPause() {
		clearPauseTimer();
		const secs = Math.max(1, Math.round(pauseSeconds || 10));
		pauseRemaining = secs;
		phase = 'answer_pause';
		pauseTimer = setInterval(() => {
			pauseRemaining -= 1;
			if (pauseRemaining <= 0) {
				clearPauseTimer();
				phase = 'completed';
				onAutoAdvance();
			}
		}, 1000);
	}

	async function playCurrentTrack() {
		if (!audioEl || !currentSrc) {
			startAnswerPause();
			return;
		}
		autoplayBlocked = false;
		playbackError = '';
		try {
			audioEl.playbackRate = 1;
			await audioEl.play();
			phase = 'playing';
		} catch {
			autoplayBlocked = true;
			phase = 'ready';
		}
	}

	$effect(() => {
		if (questionKey !== lastQuestionKey) {
			lastQuestionKey = questionKey;
			clearPauseTimer();
			trackIndex = 0;
			currentTime = 0;
			duration = 0;
			pauseRemaining = 0;
			autoplayBlocked = false;
			playbackError = '';
			phase = 'ready';

			if (validUrls.length === 0) {
				startAnswerPause();
			} else {
				queueMicrotask(() => {
					void playCurrentTrack();
				});
			}
		}

		return () => {
			clearPauseTimer();
		};
	});

	function handleEnded() {
		if (trackIndex + 1 < validUrls.length) {
			trackIndex += 1;
			currentTime = 0;
			duration = 0;
			queueMicrotask(() => {
				void playCurrentTrack();
			});
			return;
		}
		startAnswerPause();
	}

	function handleLoadedMetadata() {
		if (!audioEl) return;
		duration = Number.isFinite(audioEl.duration) ? audioEl.duration : 0;
	}

	function handleTimeUpdate() {
		if (!audioEl) return;
		currentTime = audioEl.currentTime;
		if (Number.isFinite(audioEl.duration) && audioEl.duration > 0) {
			duration = audioEl.duration;
		}
	}

	function handleError() {
		playbackError = 'Audio tidak dapat dimuat. Melanjutkan ke jeda jawab...';
		startAnswerPause();
	}
</script>

<div
	class="flex flex-col gap-3 rounded-2xl border border-amber-300/80 bg-amber-50/40 p-4 dark:border-amber-900/60 dark:bg-amber-950/20"
	data-jlpt-choukai-strict
>
	{#if currentSrc}
		<audio
			bind:this={audioEl}
			src={currentSrc}
			preload="auto"
			onloadedmetadata={handleLoadedMetadata}
			ontimeupdate={handleTimeUpdate}
			onended={handleEnded}
			onerror={handleError}
		></audio>
	{/if}

	<div class="flex flex-wrap items-center justify-between gap-2">
		<div class="flex items-center gap-2">
			<span
				class="inline-flex size-8 items-center justify-center rounded-lg bg-amber-100 text-amber-800 dark:bg-amber-950 dark:text-amber-300"
			>
				<Volume2 class="size-4 {phase === 'playing' ? 'animate-pulse' : ''}" aria-hidden="true" />
			</span>
			<div>
				<p class="text-sm font-semibold text-foreground">
					Audio Choukai Mode Ketat
					{#if validUrls.length > 1}
						<span class="text-xs font-normal text-muted-foreground">
							(Bagian {trackIndex + 1}/{validUrls.length})
						</span>
					{/if}
				</p>
				<p class="text-xs text-muted-foreground">
					Audio diputar 1 kali otomatis tanpa jeda/ulang. Soal berpindah otomatis setelah jeda
					jawab.
				</p>
			</div>
		</div>

		<Badge
			variant="outline"
			class="gap-1 border-amber-300 bg-amber-50 text-amber-800 dark:border-amber-800 dark:bg-amber-950/40 dark:text-amber-300"
		>
			<Lock class="size-3" aria-hidden="true" />
			{#if phase === 'playing'}
				Sedang Diputar (1x)
			{:else if phase === 'answer_pause'}
				Jeda Jawab ({pauseRemaining}d)
			{:else if phase === 'completed'}
				Selesai
			{:else}
				Siap Putar (1x)
			{/if}
		</Badge>
	</div>

	{#if phase === 'ready' && autoplayBlocked}
		<div class="flex items-center gap-3">
			<Button type="button" onclick={() => void playCurrentTrack()} class="gap-1.5">
				<Play class="size-4" aria-hidden="true" />
				Mulai Putar Audio (1x)
			</Button>
			<span class="text-xs text-muted-foreground">
				Browser memerlukan klik untuk memulai audio pertama kali.
			</span>
		</div>
	{:else if phase === 'answer_pause'}
		<div
			class="flex items-center justify-between gap-3 rounded-xl border border-amber-300 bg-background px-4 py-2.5 text-sm"
		>
			<div class="flex items-center gap-2 font-medium text-foreground">
				<Clock class="size-4 text-amber-600" aria-hidden="true" />
				<span>
					{isLastQuestion
						? 'Waktu memilih jawaban sebelum selesai:'
						: 'Waktu memilih jawaban sebelum lanjut otomatis:'}
				</span>
			</div>
			<span class="text-base font-bold text-amber-700 tabular-nums dark:text-amber-300">
				{pauseRemaining} detik
			</span>
		</div>
	{:else if validUrls.length > 0}
		<div class="flex items-center gap-3">
			<div
				class="h-2.5 flex-1 overflow-hidden rounded-full bg-muted"
				role="progressbar"
				aria-label="Progres audio Choukai"
				aria-valuenow={Math.round(progressPercent)}
				aria-valuemin={0}
				aria-valuemax={100}
			>
				<div
					class="h-full bg-amber-500 transition-[width] duration-150"
					style:width={`${progressPercent}%`}
				></div>
			</div>
			<span class="shrink-0 text-xs font-medium text-muted-foreground tabular-nums">
				{formatAudioTime(currentTime)} / {formatAudioTime(duration)}
			</span>
		</div>
	{/if}

	{#if playbackError}
		<p class="text-xs text-destructive" role="alert">{playbackError}</p>
	{/if}
</div>
