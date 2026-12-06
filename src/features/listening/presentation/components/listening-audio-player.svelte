<script lang="ts">
	import { Badge } from '$lib/components/ui/badge/index.js';
	import { Button } from '$lib/components/ui/button/index.js';
	import type { ListeningAttemptMode } from '../../domain/entities/listening.entity';
	import {
		canStartOrResumeAudio,
		formatAudioTime,
		getListeningPlayerCapabilities,
		normalizePlaybackRate,
		type AudioPlaybackStatus,
		type ListeningPlaybackRate
	} from '../models/listening-player.model';
	import { Lock, Pause, Play, RotateCcw, Volume2 } from 'lucide-svelte';

	interface Props {
		src?: string;
		mode: ListeningAttemptMode;
		isReview?: boolean;
		compact?: boolean;
		label?: string;
		playCount?: number;
		onPlayedOnce?: () => void;
	}

	let {
		src = '',
		mode,
		isReview = false,
		compact = false,
		label = 'Audio Soal',
		playCount = 0,
		onPlayedOnce
	}: Props = $props();

	let audioEl = $state<HTMLAudioElement | null>(null);
	let status = $state<AudioPlaybackStatus>('idle');
	let currentTime = $state(0);
	let duration = $state(0);
	let playbackRate = $state<ListeningPlaybackRate>(1);
	let playbackError = $state('');
	let localPlayCount = $state(0);

	const effectivePlayCount = $derived(Math.max(playCount, localPlayCount));
	const capabilities = $derived(getListeningPlayerCapabilities(mode, isReview));
	const effectiveRate = $derived(normalizePlaybackRate(mode, playbackRate, isReview));
	const isSimulationLocked = $derived(
		!capabilities.canReplay && (effectivePlayCount > 0 || status === 'ended')
	);
	const canPlayAction = $derived(
		Boolean(src) && canStartOrResumeAudio(mode, effectivePlayCount, status, isReview)
	);
	const progressPercent = $derived(
		duration > 0 ? Math.min(100, Math.max(0, (currentTime / duration) * 100)) : 0
	);

	let lastSrc = $state('');
	$effect(() => {
		if (src !== lastSrc) {
			lastSrc = src;
			status = 'idle';
			currentTime = 0;
			duration = 0;
			playbackError = '';
			localPlayCount = 0;
		}
	});

	$effect(() => {
		if (audioEl) {
			audioEl.playbackRate = effectiveRate;
		}
	});

	async function handlePlayOrPause() {
		if (!audioEl || !src) return;
		playbackError = '';

		if (status === 'playing') {
			if (!capabilities.canPause) return;
			audioEl.pause();
			status = 'paused';
			return;
		}

		if (!canPlayAction) return;

		if (status === 'ended' && capabilities.canReplay) {
			audioEl.currentTime = 0;
			currentTime = 0;
		}

		try {
			audioEl.playbackRate = effectiveRate;
			await audioEl.play();
			status = 'playing';
		} catch {
			playbackError = 'Audio tidak dapat diputar. Pastikan koneksi stabil dan coba lagi.';
			status = 'idle';
		}
	}

	async function handleReplay() {
		if (!audioEl || !src || !capabilities.canReplay) return;
		playbackError = '';
		try {
			audioEl.currentTime = 0;
			currentTime = 0;
			audioEl.playbackRate = effectiveRate;
			await audioEl.play();
			status = 'playing';
		} catch {
			playbackError = 'Gagal mengulang audio.';
		}
	}

	function handleSeek(event: Event) {
		if (!audioEl || !capabilities.canSeek) return;
		const target = event.currentTarget as HTMLInputElement;
		const nextTime = Number(target.value);
		if (Number.isFinite(nextTime)) {
			audioEl.currentTime = nextTime;
			currentTime = nextTime;
		}
	}

	function handleSetRate(rate: ListeningPlaybackRate) {
		if (!capabilities.allowedRates.includes(rate)) return;
		playbackRate = rate;
		if (audioEl) {
			audioEl.playbackRate = rate;
		}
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

	function handleEnded() {
		status = 'ended';
		localPlayCount += 1;
		onPlayedOnce?.();
	}

	function handleAudioError() {
		status = 'idle';
		playbackError = 'Berkas audio gagal dimuat.';
	}
</script>

{#if !src}
	<div
		class="flex items-center gap-2 rounded-xl border border-dashed border-border bg-muted/30 px-4 py-3 text-sm text-muted-foreground"
		data-listening-audio-missing
	>
		<Volume2 class="size-4 shrink-0" aria-hidden="true" />
		<span>Audio belum tersedia untuk item ini.</span>
	</div>
{:else if compact}
	<div class="flex items-center gap-2" data-listening-audio-player="compact">
		<audio
			bind:this={audioEl}
			{src}
			preload="metadata"
			onloadedmetadata={handleLoadedMetadata}
			ontimeupdate={handleTimeUpdate}
			onended={handleEnded}
			onerror={handleAudioError}
		></audio>
		<Button
			type="button"
			size="sm"
			variant={status === 'playing' ? 'default' : 'outline'}
			class="h-8 gap-1.5 text-xs"
			disabled={status === 'playing' ? !capabilities.canPause : !canPlayAction}
			aria-label={label}
			onclick={(event) => {
				event.stopPropagation();
				void handlePlayOrPause();
			}}
		>
			{#if isSimulationLocked}
				<Lock class="size-3.5" aria-hidden="true" />
				<span>Sudah diputar</span>
			{:else if status === 'playing'}
				{#if capabilities.canPause}
					<Pause class="size-3.5" aria-hidden="true" />
					<span>Jeda</span>
				{:else}
					<Volume2 class="size-3.5 animate-pulse" aria-hidden="true" />
					<span>Memutar...</span>
				{/if}
			{:else}
				<Play class="size-3.5" aria-hidden="true" />
				<span>{label}</span>
			{/if}
		</Button>
		{#if duration > 0}
			<span class="text-xs text-muted-foreground tabular-nums">
				{formatAudioTime(currentTime)} / {formatAudioTime(duration)}
			</span>
		{/if}
		{#if playbackError}
			<span class="text-xs text-destructive">{playbackError}</span>
		{/if}
	</div>
{:else}
	<div
		class="flex flex-col gap-3 rounded-2xl border border-border bg-card p-4 shadow-xs"
		data-listening-audio-player={isReview ? 'review' : mode}
	>
		<audio
			bind:this={audioEl}
			{src}
			preload="metadata"
			onloadedmetadata={handleLoadedMetadata}
			ontimeupdate={handleTimeUpdate}
			onended={handleEnded}
			onerror={handleAudioError}
		></audio>

		<div class="flex flex-wrap items-center justify-between gap-2">
			<div class="flex items-center gap-2">
				<span
					class="inline-flex size-8 items-center justify-center rounded-lg bg-violet-100 text-violet-700 dark:bg-violet-950/70 dark:text-violet-300"
				>
					<Volume2 class="size-4" aria-hidden="true" />
				</span>
				<div>
					<p class="text-sm font-semibold text-foreground">{label}</p>
					<p class="text-xs text-muted-foreground">
						{#if isReview}
							Mode pembahasan — audio dapat diulang bebas.
						{:else if mode === 'simulation'}
							Mode simulasi — audio hanya dapat diputar 1 kali tanpa jeda atau ulang.
						{:else}
							Mode latihan — bebas ulang dan atur kecepatan (0.75x / 1x).
						{/if}
					</p>
				</div>
			</div>

			{#if !isReview && mode === 'simulation'}
				<Badge
					variant="outline"
					class="gap-1 border-amber-300 bg-amber-50 text-amber-800 dark:border-amber-800 dark:bg-amber-950/40 dark:text-amber-300"
					data-simulation-audio-badge
				>
					<Lock class="size-3" aria-hidden="true" />
					{isSimulationLocked
						? 'Sudah diputar (1x)'
						: status === 'playing'
							? 'Sedang diputar (1x)'
							: 'Putar 1x saja'}
				</Badge>
			{:else}
				<div class="flex items-center gap-1" role="group" aria-label="Kecepatan audio">
					{#each capabilities.allowedRates as rate (rate)}
						<Button
							type="button"
							size="sm"
							variant={effectiveRate === rate ? 'default' : 'outline'}
							class="h-7 px-2.5 text-xs tabular-nums"
							aria-pressed={effectiveRate === rate}
							data-audio-speed={rate}
							onclick={() => handleSetRate(rate)}
						>
							{rate}x
						</Button>
					{/each}
				</div>
			{/if}
		</div>

		<div class="flex flex-wrap items-center gap-2.5">
			<Button
				type="button"
				variant={isSimulationLocked ? 'secondary' : 'default'}
				class="gap-1.5"
				disabled={status === 'playing' ? !capabilities.canPause : !canPlayAction}
				data-audio-play-button
				onclick={() => void handlePlayOrPause()}
			>
				{#if isSimulationLocked}
					<Lock class="size-4" aria-hidden="true" />
					<span>Audio Sudah Diputar</span>
				{:else if status === 'playing'}
					{#if capabilities.canPause}
						<Pause class="size-4" aria-hidden="true" />
						<span>Jeda</span>
					{:else}
						<Volume2 class="size-4 animate-pulse" aria-hidden="true" />
						<span>Sedang Memutar...</span>
					{/if}
				{:else}
					<Play class="size-4" aria-hidden="true" />
					<span>
						{!isReview && mode === 'simulation'
							? 'Putar Audio (1x)'
							: status === 'paused'
								? 'Lanjutkan'
								: 'Putar Audio'}
					</span>
				{/if}
			</Button>

			{#if capabilities.canReplay}
				<Button
					type="button"
					variant="outline"
					class="gap-1.5"
					data-audio-replay-button
					onclick={() => void handleReplay()}
				>
					<RotateCcw class="size-4" aria-hidden="true" />
					<span>Ulang</span>
				</Button>
			{/if}

			<div class="flex min-w-44 flex-1 items-center gap-2.5">
				{#if capabilities.canSeek}
					<input
						type="range"
						min={0}
						max={duration || 100}
						step={0.1}
						value={currentTime}
						disabled={duration <= 0}
						aria-label="Posisi audio"
						data-audio-seek
						oninput={handleSeek}
						class="h-2 w-full cursor-pointer accent-primary disabled:cursor-not-allowed"
					/>
				{:else}
					<div
						class="h-2 w-full overflow-hidden rounded-full bg-muted"
						role="progressbar"
						aria-label="Progres audio"
						aria-valuenow={Math.round(progressPercent)}
						aria-valuemin={0}
						aria-valuemax={100}
						data-audio-progress-readonly
					>
						<div
							class="h-full bg-primary transition-[width] duration-150"
							style:width={`${progressPercent}%`}
						></div>
					</div>
				{/if}
				<span class="shrink-0 text-xs font-medium text-muted-foreground tabular-nums">
					{formatAudioTime(currentTime)} / {formatAudioTime(duration)}
				</span>
			</div>
		</div>

		{#if playbackError}
			<p class="text-xs text-destructive" role="alert">{playbackError}</p>
		{/if}
	</div>
{/if}
