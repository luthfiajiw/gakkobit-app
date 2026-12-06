<script lang="ts">
	import { untrack } from 'svelte';
	import { Badge } from '$lib/components/ui/badge/index.js';
	import { Button } from '$lib/components/ui/button/index.js';
	import { cn } from '$lib/utils.js';
	import {
		clampStrokePoint,
		formatStrokePolyline,
		normalizeStrokeGuideData,
		type StrokeGuideData,
		type StrokePoint
	} from '$lib/stroke/stroke-evaluator';
	import { computeStrokeLabelPosition } from '../models/kanji-stroke-animator.model';
	import {
		applyWritingPracticeStroke,
		createWritingPracticeState,
		markGuideVisible,
		type KanjiWritingPracticeResult
	} from '../models/kanji-writing-practice.model';
	import {
		AlertCircle,
		CheckCircle2,
		Eye,
		EyeOff,
		RotateCcw,
		Sparkles
	} from 'lucide-svelte';

	interface Props {
		character: string;
		strokeData: StrokeGuideData | null | undefined;
		initialShowGuide?: boolean;
		compact?: boolean;
		disabled?: boolean;
		class?: string;
		onComplete?: (result: KanjiWritingPracticeResult) => void;
	}

	let {
		character,
		strokeData,
		initialShowGuide = true,
		compact = false,
		disabled = false,
		class: className = '',
		onComplete
	}: Props = $props();

	const instanceId = $props.id();
	const arrowMarkerId = $derived(`kanji-writing-arrow-${instanceId}`);
	const guide = $derived(normalizeStrokeGuideData(strokeData));
	const viewBox = $derived(guide?.view_box ?? 109);
	const totalStrokes = $derived(guide?.strokes.length ?? 0);

	let showGuide = $state(untrack(() => initialShowGuide));
	let practiceState = $state(createWritingPracticeState(untrack(() => initialShowGuide)));
	let completedResult = $state<KanjiWritingPracticeResult | null>(null);
	let svgElement = $state<SVGSVGElement | null>(null);
	let currentPoints = $state<StrokePoint[]>([]);
	let rejectedPoints = $state<StrokePoint[]>([]);
	let pointerId = $state<number | null>(null);
	let lastSignature = '';

	const isCompleted = $derived(practiceState.lastOutcome === 'completed');
	const expectedStrokeIndex = $derived(practiceState.completedStrokes.length);

	const writingInkColor = 'oklch(54.7% 0.021 43.1)';

	function pointFromEvent(event: PointerEvent): StrokePoint {
		const svg =
			svgElement ??
			(event.currentTarget instanceof SVGSVGElement
				? event.currentTarget
				: (event.target as SVGSVGElement));
		const rect = svg.getBoundingClientRect();
		const width = rect.width || 1;
		const height = rect.height || 1;
		const rawX = ((event.clientX - rect.left) / width) * viewBox;
		const rawY = ((event.clientY - rect.top) / height) * viewBox;
		return clampStrokePoint(rawX, rawY, viewBox);
	}

	function handlePointerDown(event: PointerEvent): void {
		if (!guide || disabled || isCompleted || pointerId !== null) return;
		const svg = svgElement ?? (event.currentTarget as SVGSVGElement | null);
		if (svg && typeof svg.setPointerCapture === 'function') {
			try {
				svg.setPointerCapture(event.pointerId);
			} catch {
				// Synthetic pointer events in tests may not support capture.
			}
		}
		pointerId = event.pointerId;
		rejectedPoints = [];
		currentPoints = [pointFromEvent(event)];
	}

	function handlePointerMove(event: PointerEvent): void {
		if (pointerId !== event.pointerId || currentPoints.length === 0) return;
		const next = pointFromEvent(event);
		const previous = currentPoints.at(-1)!;
		if (Math.hypot(next.x - previous.x, next.y - previous.y) >= 0.4 && currentPoints.length < 255) {
			currentPoints = [...currentPoints, next];
		}
	}

	function handlePointerUp(event: PointerEvent): void {
		if (!guide || pointerId !== event.pointerId) return;
		const points = [...currentPoints, pointFromEvent(event)];
		pointerId = null;
		currentPoints = [];

		const evaluation = applyWritingPracticeStroke(practiceState, guide, points, character);
		practiceState = evaluation.state;

		if (!evaluation.accepted) {
			rejectedPoints = points;
			return;
		}

		rejectedPoints = [];
		if (evaluation.completedResult) {
			completedResult = evaluation.completedResult;
			onComplete?.(evaluation.completedResult);
		}
	}

	function handlePointerCancel(): void {
		pointerId = null;
		currentPoints = [];
	}

	function handleToggleGuide(): void {
		const next = !showGuide;
		showGuide = next;
		practiceState = markGuideVisible(practiceState, next);
	}

	function handleReset(): void {
		handlePointerCancel();
		rejectedPoints = [];
		completedResult = null;
		practiceState = createWritingPracticeState(showGuide);
	}

	$effect(() => {
		const sig = guide ? `${character}:${guide.view_box}:${guide.strokes.length}` : `${character}:empty`;
		if (sig !== lastSignature) {
			lastSignature = sig;
			handlePointerCancel();
			rejectedPoints = [];
			completedResult = null;
			practiceState = createWritingPracticeState(showGuide);
		}
	});
</script>

<div
	class={cn('flex flex-col gap-3', className)}
	data-kanji-writing-practice
	data-character={character}
>
	{#if !guide}
		<div
			class="flex aspect-square w-full max-w-xs flex-col items-center justify-center rounded-2xl border border-dashed border-border bg-muted/30 p-6 text-center"
			role="status"
		>
			<span class="text-5xl font-bold text-foreground/80" lang="ja">{character}</span>
			<p class="mt-3 text-xs text-muted-foreground">
				Latihan menulis belum tersedia karena data goresan kanji ini belum lengkap.
			</p>
		</div>
	{:else}
		<!-- Top toolbar -->
		<div class="flex flex-wrap items-center justify-between gap-2">
			<div class="flex items-center gap-2">
				<Badge variant="outline" class="text-xs font-semibold tabular-nums" data-writing-progress>
					Goresan {practiceState.completedStrokes.length} / {totalStrokes}
				</Badge>
				{#if practiceState.mistakes > 0}
					<span class="text-xs text-muted-foreground tabular-nums">
						{practiceState.mistakes} ulangan
					</span>
				{/if}
			</div>

			<div class="flex items-center gap-1.5">
				<Button
					type="button"
					variant="outline"
					size="sm"
					class="h-8 gap-1.5 px-2.5 text-xs"
					aria-pressed={showGuide}
					onclick={handleToggleGuide}
				>
					{#if showGuide}
						<EyeOff class="size-3.5" aria-hidden="true" />
						Sembunyikan Panduan
					{:else}
						<Eye class="size-3.5" aria-hidden="true" />
						Tampilkan Panduan
					{/if}
				</Button>

				<Button
					type="button"
					variant="outline"
					size="sm"
					class="h-8 gap-1.5 px-2.5 text-xs"
					onclick={handleReset}
					disabled={disabled ||
						(practiceState.completedStrokes.length === 0 &&
							practiceState.totalAttempts === 0 &&
							currentPoints.length === 0)}
				>
					<RotateCcw class="size-3.5" aria-hidden="true" />
					Ulangi
				</Button>
			</div>
		</div>

		<!-- Writing SVG Canvas -->
		<div
			class={cn(
				'mx-auto w-full overflow-hidden rounded-2xl border border-kelp-200 bg-white shadow-xs dark:border-border dark:bg-zinc-950',
				compact ? 'max-w-64' : 'max-w-80 sm:max-w-96'
			)}
		>
			<svg
				bind:this={svgElement}
				data-writing-canvas
				viewBox={`0 0 ${viewBox} ${viewBox}`}
				class={cn(
					'block aspect-square w-full touch-none select-none',
					!disabled && !isCompleted && 'cursor-crosshair'
				)}
				role="img"
				aria-label={showGuide
					? `Kanvas latihan menulis kanji ${character} dengan panduan, ${totalStrokes} goresan`
					: `Kanvas latihan menulis kanji ${character} tanpa panduan, ${totalStrokes} goresan`}
				onpointerdown={handlePointerDown}
				onpointermove={handlePointerMove}
				onpointerup={handlePointerUp}
				onpointercancel={handlePointerCancel}
			>
				<defs>
					<marker
						id={arrowMarkerId}
						markerWidth="4"
						markerHeight="4"
						refX="3"
						refY="2"
						orient="auto"
						markerUnits="userSpaceOnUse"
					>
						<path d="M0,0 L4,2 L0,4 Z" fill="var(--color-primary)" />
					</marker>
				</defs>

				<!-- Always-visible writing grid -->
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

				<!-- Optional trace guide -->
				{#if showGuide}
					<g data-writing-guide="visible">
						{#each guide.strokes as stroke, index (index)}
							{@const labelPos = computeStrokeLabelPosition(stroke, viewBox)}
							{@const isCurrent = index === expectedStrokeIndex}
							{@const isDone = index < expectedStrokeIndex}
							<path
								d={stroke.path}
								fill="none"
								stroke={isCurrent ? 'var(--color-primary)' : '#9ca3af'}
								stroke-width={isCurrent ? 4 : 3.6}
								stroke-linecap="round"
								stroke-linejoin="round"
								opacity={isDone ? 0.2 : isCurrent ? 0.55 : 0.35}
							/>
							{#if stroke.points[0]}
								<circle
									cx={stroke.points[0].x}
									cy={stroke.points[0].y}
									r={isCurrent ? 3 : 2}
									fill={isCurrent ? 'var(--color-primary)' : '#6b7280'}
									opacity={isDone ? 0.25 : isCurrent ? 0.95 : 0.45}
								/>
							{/if}
							<text
								x={labelPos.x}
								y={labelPos.y}
								fill={isCurrent ? 'var(--color-primary)' : '#6b7280'}
								font-size="6.5"
								font-weight="700"
								text-anchor="middle"
								opacity={isDone ? 0.35 : 0.9}
							>
								{index + 1}
							</text>
							{#if isCurrent && stroke.points.length >= 29}
								<line
									x1={stroke.points[25].x}
									y1={stroke.points[25].y}
									x2={stroke.points[28].x}
									y2={stroke.points[28].y}
									stroke="var(--color-primary)"
									stroke-width="1.2"
									marker-end={`url(#${arrowMarkerId})`}
								/>
							{/if}
						{/each}
					</g>
				{/if}

				<!-- Accepted user strokes -->
				{#each practiceState.completedStrokes as points, index (index)}
					<polyline
						points={formatStrokePolyline(points)}
						fill="none"
						stroke={writingInkColor}
						stroke-width="3.6"
						stroke-linecap="round"
						stroke-linejoin="round"
						data-user-stroke={index + 1}
					/>
				{/each}

				<!-- Last rejected stroke visual cue -->
				{#if rejectedPoints.length > 1}
					<polyline
						points={formatStrokePolyline(rejectedPoints)}
						fill="none"
						stroke="#e11d48"
						stroke-width="2.6"
						stroke-dasharray="3 2"
						stroke-linecap="round"
						stroke-linejoin="round"
						opacity="0.7"
						data-rejected-stroke
					/>
				{/if}

				<!-- Active pointer stroke -->
				{#if currentPoints.length > 1}
					<polyline
						points={formatStrokePolyline(currentPoints)}
						fill="none"
						stroke={writingInkColor}
						stroke-width="3"
						stroke-linecap="round"
						stroke-linejoin="round"
					/>
				{/if}
			</svg>
		</div>

		<!-- Live feedback / completion accuracy summary -->
		{#if completedResult}
			<div
				class="flex flex-col gap-3 rounded-xl border border-emerald-200 bg-emerald-50/80 p-3.5 text-emerald-900 dark:border-emerald-900 dark:bg-emerald-950/40 dark:text-emerald-200"
				role="status"
				data-writing-summary
			>
				<div class="flex items-center justify-between gap-2">
					<div class="flex items-center gap-2 text-sm font-semibold">
						<CheckCircle2 class="size-4 shrink-0 text-emerald-600 dark:text-emerald-400" />
						<span>Latihan menulis selesai!</span>
					</div>
					<Badge
						variant="outline"
						class="border-emerald-300 bg-emerald-100/80 text-xs font-bold text-emerald-800 dark:border-emerald-800 dark:bg-emerald-950 dark:text-emerald-200"
					>
						Akurasi {completedResult.accuracyPercent}%
					</Badge>
				</div>

				<div class="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs opacity-90">
					<span>{completedResult.correctStrokes} goresan benar</span>
					<span>·</span>
					<span>{completedResult.mistakes} kesalahan</span>
					<span>·</span>
					<span>{completedResult.usedGuide ? 'Mode Panduan' : 'Mode Tanpa Panduan'}</span>
				</div>
			</div>
		{:else}
			<div
				class={cn(
					'flex items-start gap-2 rounded-xl border px-3.5 py-2.5 text-xs leading-relaxed',
					practiceState.lastOutcome === 'incorrect'
						? 'border-rose-200 bg-rose-50/70 text-rose-800 dark:border-rose-900 dark:bg-rose-950/40 dark:text-rose-200'
						: practiceState.lastOutcome === 'correct'
							? 'border-emerald-200 bg-emerald-50/70 text-emerald-800 dark:border-emerald-900 dark:bg-emerald-950/40 dark:text-emerald-200'
							: 'border-border bg-muted/40 text-muted-foreground'
				)}
				role="status"
				data-writing-feedback={practiceState.lastOutcome}
			>
				{#if practiceState.lastOutcome === 'incorrect'}
					<AlertCircle class="mt-0.5 size-4 shrink-0" aria-hidden="true" />
				{:else if practiceState.lastOutcome === 'correct'}
					<CheckCircle2 class="mt-0.5 size-4 shrink-0" aria-hidden="true" />
				{:else}
					<Sparkles class="mt-0.5 size-4 shrink-0 text-primary" aria-hidden="true" />
				{/if}
				<span>
					{practiceState.lastMessage ||
						(showGuide
							? `Tarik goresan ${expectedStrokeIndex + 1} mengikuti panduan angka dan arah panah.`
							: `Tulis kanji ${character} tanpa panduan sesuai urutan goresan (goresan ${expectedStrokeIndex + 1} dari ${totalStrokes}).`)}
				</span>
			</div>
		{/if}
	{/if}
</div>
