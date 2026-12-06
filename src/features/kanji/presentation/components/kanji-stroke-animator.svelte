<script lang="ts">
	import { onDestroy, untrack } from 'svelte';
	import { Button } from '$lib/components/ui/button/index.js';
	import { cn } from '$lib/utils.js';
	import {
		normalizeStrokeGuideData,
		type StrokeGuideData,
		type StrokePathData
	} from '$lib/stroke/stroke-evaluator';
	import {
		KANJI_ANIMATION_SPEEDS,
		computeStrokeDashOffset,
		computeStrokeDurationMs,
		computeStrokeGapMs,
		computeStrokeLabelPosition,
		stepNextStroke,
		stepPreviousStroke,
		type KanjiAnimationSpeed
	} from '../models/kanji-stroke-animator.model';
	import {
		Hash,
		Pause,
		Play,
		RotateCcw,
		SkipBack,
		SkipForward
	} from 'lucide-svelte';

	interface Props {
		character: string;
		strokeData: StrokeGuideData | null | undefined;
		initialSpeed?: KanjiAnimationSpeed;
		initialShowNumbers?: boolean;
		compact?: boolean;
		class?: string;
	}

	let {
		character,
		strokeData,
		initialSpeed = 1,
		initialShowNumbers = true,
		compact = false,
		class: className = ''
	}: Props = $props();

	const guide = $derived(normalizeStrokeGuideData(strokeData));
	const viewBox = $derived(guide?.view_box ?? 109);
	const totalStrokes = $derived(guide?.strokes.length ?? 0);

	let speed = $state<KanjiAnimationSpeed>(untrack(() => initialSpeed));
	let showNumbers = $state<boolean>(untrack(() => initialShowNumbers));
	let isPlaying = $state(false);
	let completedCount = $state(0);
	let activeStrokeIndex = $state<number | null>(null);
	let activeStrokeProgress = $state(0);

	let pathElements = $state<(SVGPathElement | null)[]>([]);
	let rafId: number | null = null;
	let gapTimer: ReturnType<typeof setTimeout> | null = null;
	let lastStrokeSignature = '';

	function cancelTimers(): void {
		if (rafId !== null && typeof cancelAnimationFrame === 'function') {
			cancelAnimationFrame(rafId);
		}
		rafId = null;
		if (gapTimer !== null) {
			clearTimeout(gapTimer);
		}
		gapTimer = null;
	}

	function estimateFallbackLength(stroke: StrokePathData): number {
		let total = 0;
		for (let i = 1; i < stroke.points.length; i++) {
			total += Math.hypot(
				stroke.points[i].x - stroke.points[i - 1].x,
				stroke.points[i].y - stroke.points[i - 1].y
			);
		}
		return Math.max(24, total);
	}

	function getStrokeLength(index: number, stroke: StrokePathData): number {
		const el = pathElements[index];
		if (el && typeof el.getTotalLength === 'function') {
			try {
				const measured = el.getTotalLength();
				if (Number.isFinite(measured) && measured > 0) return measured;
			} catch {
				// Fall back to geometric polyline length when SVG geometry is unavailable.
			}
		}
		return estimateFallbackLength(stroke);
	}

	function animateStroke(index: number, startProgress = 0): void {
		if (!guide || index >= guide.strokes.length) {
			isPlaying = false;
			activeStrokeIndex = null;
			activeStrokeProgress = 0;
			return;
		}

		cancelTimers();
		activeStrokeIndex = index;
		activeStrokeProgress = startProgress;

		const duration = computeStrokeDurationMs(speed);
		const startTime = performance.now() - startProgress * duration;

		const tick = (now: number) => {
			if (!isPlaying) return;
			const progress = Math.min(1, (now - startTime) / duration);
			activeStrokeProgress = progress;

			if (progress < 1) {
				rafId = requestAnimationFrame(tick);
				return;
			}

			rafId = null;
			completedCount = index + 1;
			activeStrokeIndex = null;
			activeStrokeProgress = 0;

			if (completedCount >= guide.strokes.length) {
				isPlaying = false;
				return;
			}

			gapTimer = setTimeout(() => {
				gapTimer = null;
				if (isPlaying) {
					animateStroke(completedCount, 0);
				}
			}, computeStrokeGapMs(speed));
		};

		rafId = requestAnimationFrame(tick);
	}

	function handlePlayPause(): void {
		if (!guide || totalStrokes === 0) return;

		if (isPlaying) {
			isPlaying = false;
			cancelTimers();
			return;
		}

		isPlaying = true;
		if (activeStrokeIndex !== null && activeStrokeProgress > 0 && activeStrokeProgress < 1) {
			animateStroke(activeStrokeIndex, activeStrokeProgress);
			return;
		}

		if (completedCount >= totalStrokes) {
			completedCount = 0;
		}
		animateStroke(completedCount, 0);
	}

	function handleReplay(): void {
		if (!guide || totalStrokes === 0) return;
		cancelTimers();
		completedCount = 0;
		activeStrokeIndex = null;
		activeStrokeProgress = 0;
		isPlaying = true;
		animateStroke(0, 0);
	}

	function handlePreviousStroke(): void {
		if (!guide || totalStrokes === 0) return;
		isPlaying = false;
		cancelTimers();
		activeStrokeIndex = null;
		activeStrokeProgress = 0;
		completedCount = stepPreviousStroke(completedCount, totalStrokes);
	}

	function handleNextStroke(): void {
		if (!guide || totalStrokes === 0) return;
		isPlaying = false;
		cancelTimers();
		activeStrokeIndex = null;
		activeStrokeProgress = 0;
		completedCount = stepNextStroke(completedCount, totalStrokes);
	}

	function handleSelectSpeed(nextSpeed: KanjiAnimationSpeed): void {
		speed = nextSpeed;
		if (isPlaying && activeStrokeIndex !== null) {
			animateStroke(activeStrokeIndex, activeStrokeProgress);
		}
	}

	$effect(() => {
		const sig = guide ? `${character}:${guide.view_box}:${guide.strokes.length}` : `${character}:empty`;
		if (sig !== lastStrokeSignature) {
			lastStrokeSignature = sig;
			cancelTimers();
			isPlaying = false;
			activeStrokeIndex = null;
			activeStrokeProgress = 0;
			completedCount = guide ? guide.strokes.length : 0;
		}
	});

	onDestroy(() => {
		cancelTimers();
	});

	const displayedStrokeCount = $derived(
		activeStrokeIndex !== null ? activeStrokeIndex + 1 : completedCount
	);
</script>

<div
	class={cn('flex flex-col gap-3', className)}
	data-kanji-stroke-animator
	data-character={character}
>
	{#if !guide}
		<div
			class="flex aspect-square w-full max-w-xs flex-col items-center justify-center rounded-2xl border border-dashed border-border bg-muted/30 p-6 text-center"
			role="status"
		>
			<span class="text-5xl font-bold text-foreground/80" lang="ja">{character}</span>
			<p class="mt-3 text-xs text-muted-foreground">
				Data animasi urutan goresan belum tersedia untuk kanji ini.
			</p>
		</div>
	{:else}
		<div
			class={cn(
				'mx-auto w-full overflow-hidden rounded-2xl border border-border bg-white shadow-xs dark:bg-zinc-950',
				compact ? 'max-w-60' : 'max-w-72 sm:max-w-80'
			)}
		>
			<svg
				viewBox={`0 0 ${viewBox} ${viewBox}`}
				class="block aspect-square w-full select-none"
				role="img"
				aria-label={`Animasi urutan goresan kanji ${character}, ${totalStrokes} goresan`}
			>
				<!-- Writing guide grid -->
				<line
					x1={viewBox / 2}
					x2={viewBox / 2}
					y1="0"
					y2={viewBox}
					stroke="currentColor"
					class="text-zinc-200 dark:text-zinc-800"
					stroke-dasharray="2.5 2.5"
					stroke-width="0.6"
				/>
				<line
					x1="0"
					x2={viewBox}
					y1={viewBox / 2}
					y2={viewBox / 2}
					stroke="currentColor"
					class="text-zinc-200 dark:text-zinc-800"
					stroke-dasharray="2.5 2.5"
					stroke-width="0.6"
				/>
				<rect
					x="4"
					y="4"
					width={viewBox - 8}
					height={viewBox - 8}
					fill="none"
					stroke="currentColor"
					class="text-zinc-100 dark:text-zinc-900"
					stroke-width="0.5"
				/>

				<!-- Ghost reference paths -->
				{#each guide.strokes as stroke, index (index)}
					<path
						bind:this={pathElements[index]}
						d={stroke.path}
						fill="none"
						stroke="currentColor"
						class="text-zinc-200 dark:text-zinc-800"
						stroke-width="4"
						stroke-linecap="round"
						stroke-linejoin="round"
					/>
				{/each}

				<!-- Completed strokes -->
				{#each guide.strokes as stroke, index (index)}
					{#if index < completedCount}
						<path
							d={stroke.path}
							fill="none"
							stroke="currentColor"
							class="text-zinc-900 dark:text-zinc-100"
							stroke-width="4.2"
							stroke-linecap="round"
							stroke-linejoin="round"
							data-stroke-state="completed"
						/>
					{:else if index === activeStrokeIndex}
						{@const length = getStrokeLength(index, stroke)}
						<path
							d={stroke.path}
							fill="none"
							stroke="var(--color-primary)"
							stroke-width="4.6"
							stroke-linecap="round"
							stroke-linejoin="round"
							stroke-dasharray={length}
							stroke-dashoffset={computeStrokeDashOffset(length, activeStrokeProgress)}
							data-stroke-state="animating"
						/>
					{/if}
				{/each}

				<!-- Stroke order numbers -->
				{#if showNumbers}
					{#each guide.strokes as stroke, index (index)}
						{@const pos = computeStrokeLabelPosition(stroke, viewBox)}
						{@const isActive = index === activeStrokeIndex || index === completedCount - 1}
						<g data-stroke-number={index + 1}>
							<text
								x={pos.x}
								y={pos.y}
								font-size="6.5"
								font-weight="700"
								text-anchor="middle"
								fill={isActive ? 'var(--color-primary)' : 'currentColor'}
								class={cn(!isActive && 'text-zinc-400 dark:text-zinc-500')}
							>
								{index + 1}
							</text>
						</g>
					{/each}
				{/if}
			</svg>
		</div>

		<!-- Controls -->
		<div class="flex flex-col items-center gap-2.5">
			<div class="flex flex-wrap items-center justify-center gap-1.5">
				<Button
					type="button"
					variant="outline"
					size="icon"
					class="size-8"
					onclick={handlePreviousStroke}
					disabled={completedCount <= 0 && activeStrokeIndex === null}
					aria-label="Goresan sebelumnya"
				>
					<SkipBack class="size-3.5" aria-hidden="true" />
				</Button>

				<Button
					type="button"
					size="sm"
					class="min-w-24 gap-1.5"
					onclick={handlePlayPause}
					aria-label={isPlaying ? 'Jeda animasi' : 'Putar animasi'}
				>
					{#if isPlaying}
						<Pause class="size-3.5" aria-hidden="true" />
						Jeda
					{:else}
						<Play class="size-3.5" aria-hidden="true" />
						Putar
					{/if}
				</Button>

				<Button
					type="button"
					variant="outline"
					size="icon"
					class="size-8"
					onclick={handleNextStroke}
					disabled={completedCount >= totalStrokes && activeStrokeIndex === null}
					aria-label="Goresan berikutnya"
				>
					<SkipForward class="size-3.5" aria-hidden="true" />
				</Button>

				<Button
					type="button"
					variant="outline"
					size="sm"
					class="h-8 gap-1.5 px-2.5 text-xs"
					onclick={handleReplay}
					aria-label="Putar ulang dari awal"
				>
					<RotateCcw class="size-3.5" aria-hidden="true" />
					Ulangi
				</Button>
			</div>

			<div class="flex flex-wrap items-center justify-center gap-2 text-xs text-muted-foreground">
				<span class="font-medium tabular-nums" data-stroke-counter>
					Goresan {displayedStrokeCount} / {totalStrokes}
				</span>

				<span aria-hidden="true">·</span>

				<div class="inline-flex items-center gap-1" role="group" aria-label="Kecepatan animasi">
					{#each KANJI_ANIMATION_SPEEDS as option (option)}
						<button
							type="button"
							aria-pressed={speed === option}
							onclick={() => handleSelectSpeed(option)}
							class={cn(
								'rounded-md border px-2 py-0.5 text-[11px] font-semibold tabular-nums transition-colors',
								speed === option
									? 'border-primary bg-primary text-primary-foreground'
									: 'border-border bg-card text-muted-foreground hover:bg-muted'
							)}
						>
							{option}x
						</button>
					{/each}
				</div>

				<Button
					type="button"
					variant={showNumbers ? 'secondary' : 'outline'}
					size="sm"
					class="h-7 gap-1 px-2 text-[11px]"
					aria-pressed={showNumbers}
					onclick={() => (showNumbers = !showNumbers)}
				>
					<Hash class="size-3" aria-hidden="true" />
					Nomor
				</Button>
			</div>
		</div>
	{/if}
</div>
