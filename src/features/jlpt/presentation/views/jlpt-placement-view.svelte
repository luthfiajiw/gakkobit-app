<script lang="ts">
	import { resolve } from '$app/paths';
	import type { Pathname } from '$app/types';
	import DOMPurify from 'isomorphic-dompurify';
	import { toast } from 'svelte-sonner';
	import { Badge } from '$lib/components/ui/badge/index.js';
	import { Button } from '$lib/components/ui/button/index.js';
	import * as Card from '$lib/components/ui/card/index.js';
	import {
	abandonJlptPlacementAttemptUseCase,
	getJlptPlacementStatusUseCase,
	startOrResumeJlptPlacementAttemptUseCase,
	submitJlptPlacementStageUseCase
} from '$dependencies/jlpt.dependency';
	import { getMondaiMeta, type JlptStudentStimulusGroup } from '../../domain/entities/jlpt.entity';
	import {
		PLACEMENT_STAGE_LABELS,
		type PlacementAttemptDetail,
		type PlacementStageSubmitResult,
		type PlacementStatusData
	} from '../../domain/entities/jlpt-placement.entity';
	import {
		buildAnswerInputs,
		countAnsweredQuestions,
		formatAttemptDate
	} from '../models/jlpt-exam.model';
	import { formatAccuracyPct } from '../models/jlpt-mistake.model';
	import { formatCooldownRemaining } from '../models/jlpt-placement.model';
	import JlptNarabekaeDisplay from '../components/jlpt-narabekae-display.svelte';
	import JlptPlacementResultCard from '../components/jlpt-placement-result-card.svelte';
	import JlptStimulusPanel from '../components/jlpt-stimulus-panel.svelte';
	import {
		ArrowRight,
		CircleCheck as CheckCircle2,
		Clock,
		Compass,
		LogOut,
		Play,
		Sparkles,
		Volume2
	} from '@lucide/svelte';

	interface Props {
		initialStatus: PlacementStatusData | null;
		initialAttempt: PlacementAttemptDetail | null;
		loadError: string | null;
	}

	let { initialStatus, initialAttempt, loadError }: Props = $props();

	let statusOverride = $state<PlacementStatusData | null>(null);
	let attemptOverride = $state<PlacementAttemptDetail | null | undefined>(undefined);
	let lastStageBanner = $state<PlacementStageSubmitResult | null>(null);
	let selections = $state<Record<string, number>>({});
	let starting = $state(false);
	let submitting = $state(false);
	let abandoning = $state(false);

	const status = $derived(statusOverride ?? initialStatus);
	const attempt = $derived(attemptOverride === undefined ? initialAttempt : attemptOverride);
	const activeStage = $derived(attempt?.status === 'in_progress' ? attempt.active_stage : null);
	const questions = $derived(
		activeStage ? [...activeStage.questions].sort((a, b) => a.order_index - b.order_index) : []
	);
	const stimulusMap = $derived(
		new Map<string, JlptStudentStimulusGroup>(
			(activeStage?.stimulus_groups ?? []).map((sg) => [sg.id, sg])
		)
	);
	const answeredCount = $derived(countAnsweredQuestions(questions, selections));
	const allAnswered = $derived(questions.length > 0 && answeredCount === questions.length);

	async function handleStartOrResume() {
		starting = true;
		try {
			const detail = await startOrResumeJlptPlacementAttemptUseCase.exec();
			attemptOverride = detail;
			lastStageBanner = null;
			selections = {};
		} catch (cause) {
			toast.error(cause instanceof Error ? cause.message : 'Gagal memulai Placement Test.');
		} finally {
			starting = false;
		}
	}

	async function handleSubmitStage() {
		if (!attempt || !activeStage || !allAnswered || submitting) return;
		submitting = true;
		try {
			const answers = buildAnswerInputs(questions, selections);
			const res = await submitJlptPlacementStageUseCase.exec(
				attempt.attempt_id,
				activeStage.stage_code,
				answers
			);
			attemptOverride = res.attempt;
			selections = {};
			if (res.attempt_completed) {
				lastStageBanner = null;
				toast.success('Placement Test selesai! Rekomendasi level Anda sudah siap.');
			} else {
				lastStageBanner = res;
			}
		} catch (cause) {
			toast.error(cause instanceof Error ? cause.message : 'Gagal mengumpulkan jawaban tahap.');
		} finally {
			submitting = false;
		}
	}

	async function handleAbandon() {
		if (!attempt || abandoning) return;
		if (!confirm('Keluar dan batalkan Placement Test ini? (Tidak terkena cooldown 7 hari)')) return;
		abandoning = true;
		try {
			await abandonJlptPlacementAttemptUseCase.exec(attempt.attempt_id);
			attemptOverride = null;
			lastStageBanner = null;
			selections = {};
			statusOverride = await getJlptPlacementStatusUseCase.exec().catch(() => status);
			toast.info('Placement Test dibatalkan. Anda dapat mencobanya lagi kapan saja.');
		} catch (cause) {
			toast.error(cause instanceof Error ? cause.message : 'Gagal membatalkan Placement Test.');
		} finally {
			abandoning = false;
		}
	}

	function sanitizeHtml(html: string): string {
		return DOMPurify.sanitize(html);
	}
</script>

<div class="mx-auto flex max-w-5xl flex-col gap-6 px-4 py-6 sm:px-6 sm:py-8 lg:px-8">
	<section class="space-y-1.5">
		<div
			class="inline-flex items-center gap-1.5 text-xs font-semibold tracking-wide text-primary-ink uppercase"
		>
			<Compass class="size-4" aria-hidden="true" />
			Placement Test Bertingkat (Gratis)
		</div>
		<h1 class="text-2xl font-bold tracking-tight text-foreground sm:text-3xl">
			Tes Penempatan Level JLPT
		</h1>
		<p class="max-w-2xl text-sm text-muted-foreground">
			Ukur kemampuan bahasa Jepang Anda secara bertingkat (Kana → N5 → N4 → …) dalam ±15–25 menit.
			Lulus tahap (≥ 70%) untuk naik level; hasil berupa rekomendasi belajar gratis.
		</p>
	</section>

	{#if loadError}
		<div
			class="rounded-xl border border-destructive/40 bg-destructive/10 p-4 text-sm text-destructive"
		>
			{loadError}
		</div>
	{:else if attempt?.status === 'completed' && attempt.result}
		<JlptPlacementResultCard result={attempt.result} />
	{:else if attempt?.status === 'in_progress' && activeStage}
		<!-- Stage Progress Stepper -->
		<div class="flex flex-wrap items-center gap-2" aria-label="Tahap placement test">
			{#each attempt.available_stages as stageCode (stageCode)}
				{@const hist = attempt.stage_history.find((h) => h.stage_code === stageCode)}
				{@const isCurrent = stageCode === activeStage.stage_code}
				<Badge
					variant={isCurrent ? 'default' : hist?.status === 'passed' ? 'secondary' : 'outline'}
					class="gap-1 py-1 text-xs"
				>
					{#if hist?.status === 'passed'}
						<CheckCircle2 class="size-3 text-emerald-600" />
					{/if}
					{stageCode === 'kana' ? 'Kana' : stageCode}
				</Badge>
			{/each}
		</div>

		{#if lastStageBanner && lastStageBanner.passed}
			<div
				class="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-emerald-300 bg-emerald-50/70 p-4 dark:border-emerald-800 dark:bg-emerald-950/20"
				data-stage-passed-banner
			>
				<div
					class="flex items-center gap-2.5 text-sm font-semibold text-emerald-900 dark:text-emerald-200"
				>
					<CheckCircle2 class="size-5 text-emerald-600" />
					<span>
						Lulus tahap {lastStageBanner.stage_code === 'kana'
							? 'Kana'
							: lastStageBanner.stage_code}
						({lastStageBanner.correct_count}/{lastStageBanner.total_questions} ·
						{formatAccuracyPct(lastStageBanner.accuracy_pct)})! Lanjut ke tahap
						<strong>{activeStage.stage_code}</strong>
						.
					</span>
				</div>
				<Button size="sm" variant="ghost" onclick={() => (lastStageBanner = null)}>Tutup</Button>
			</div>
		{/if}

		<!-- Active Stage Runner -->
		<Card.Root>
			<Card.Header
				class="flex flex-row flex-wrap items-center justify-between gap-3 border-b border-border/60 bg-muted/20"
			>
				<div class="space-y-0.5">
					<Card.Title class="text-lg">
						{activeStage.title || PLACEMENT_STAGE_LABELS[activeStage.stage_code]}
					</Card.Title>
					<p class="text-xs text-muted-foreground">
						Terjawab {answeredCount}/{questions.length} soal · Syarat naik tahap: ≥ {attempt.pass_threshold_pct}%
					</p>
				</div>
				<Button
					type="button"
					size="sm"
					variant="ghost"
					disabled={abandoning}
					onclick={() => void handleAbandon()}
					class="gap-1.5 text-xs text-muted-foreground hover:text-destructive"
				>
					<LogOut class="size-3.5" />
					Batalkan Tes
				</Button>
			</Card.Header>

			<Card.Content class="space-y-6 pt-6">
				{#each questions as q, idx (q.question_id)}
					{@const mondai = getMondaiMeta(q.mondai_type)}
					{@const stimulus = q.stimulus_group_id ? stimulusMap.get(q.stimulus_group_id) : null}
					<div class="space-y-4 rounded-xl border border-border bg-card p-4 sm:p-5">
						<div class="flex flex-wrap items-center justify-between gap-2">
							<div class="flex items-center gap-2">
								<Badge variant="outline">Soal {idx + 1}</Badge>
								{#if activeStage.stage_code !== 'kana'}
									<Badge variant="secondary" class="text-[11px]">{mondai.label}</Badge>
								{/if}
							</div>
						</div>

						{#if stimulus}
							<JlptStimulusPanel {stimulus} allowAudioReplay={true} />
						{/if}

						{#if q.audio_url}
							<div class="flex items-center gap-2 rounded-lg border border-border bg-muted/20 p-3">
								<Volume2 class="size-4 shrink-0 text-primary-ink" />
								<audio controls src={q.audio_url} class="h-8 flex-1"></audio>
							</div>
						{/if}

						{#if q.image_url}
							<img
								src={q.image_url}
								alt={`Gambar soal ${idx + 1}`}
								class="max-h-60 rounded-lg border border-border object-contain"
							/>
						{/if}

						{#if q.prompt_html}
							<div class="prose prose-sm dark:prose-invert max-w-none text-foreground">
								<!-- eslint-disable-next-line svelte/no-at-html-tags -->
								{@html sanitizeHtml(q.prompt_html)}
							</div>
						{:else}
							<p class="text-base font-medium text-foreground">{q.prompt_text}</p>
						{/if}

						{#if q.narabekae_slots}
							<JlptNarabekaeDisplay slots={q.narabekae_slots} />
						{/if}

						<div
							class="grid grid-cols-1 gap-2 sm:grid-cols-2"
							role="radiogroup"
							aria-label={`Pilihan soal ${idx + 1}`}
						>
							{#each q.options as opt (opt.index)}
								{@const selected = selections[q.question_id] === opt.index}
								<button
									type="button"
									role="radio"
									aria-checked={selected}
									onclick={() => (selections = { ...selections, [q.question_id]: opt.index })}
									class="flex items-center gap-2.5 rounded-xl border-2 px-3.5 py-2.5 text-left text-sm transition-colors {selected
										? 'border-primary bg-primary/5 font-semibold text-foreground'
										: 'border-border bg-background hover:border-primary/40'}"
								>
									<span
										class="inline-flex size-6 shrink-0 items-center justify-center rounded-full border text-xs font-bold {selected
											? 'border-primary bg-primary text-primary-foreground'
											: 'border-border text-muted-foreground'}"
									>
										{opt.index + 1}
									</span>
									<span class="min-w-0 flex-1">{opt.label}</span>
								</button>
							{/each}
						</div>
					</div>
				{/each}

				<div
					class="flex flex-wrap items-center justify-between gap-3 border-t border-border/60 pt-4"
				>
					<span class="text-xs text-muted-foreground">
						Terjawab {answeredCount} dari {questions.length} soal
					</span>
					<Button
						type="button"
						disabled={!allAnswered || submitting}
						onclick={() => void handleSubmitStage()}
						class="gap-1.5"
					>
						{submitting ? 'Memeriksa Tahap...' : 'Kumpulkan Jawaban Tahap Ini'}
						<ArrowRight class="size-4" />
					</Button>
				</div>
			</Card.Content>
		</Card.Root>
	{:else if status}
		<!-- Entry / Status / Cooldown Screen -->
		<Card.Root>
			<Card.Content class="space-y-6 p-6 sm:p-8">
				<div class="flex flex-wrap items-center gap-2">
					<Badge
						variant="outline"
						class="gap-1 border-emerald-300 bg-emerald-50 text-emerald-800 dark:border-emerald-800 dark:bg-emerald-950/40 dark:text-emerald-300"
					>
						<Sparkles class="size-3" />
						Selalu Gratis
					</Badge>
					<Badge variant="outline" class="gap-1">
						<Clock class="size-3" />
						±15–25 menit
					</Badge>
				</div>

				{#if status.placement_level}
					<div
						class="flex flex-wrap items-center justify-between gap-4 rounded-xl border border-border bg-muted/25 p-4"
					>
						<div class="space-y-0.5">
							<p class="text-xs text-muted-foreground">Level Saat Ini (Hasil Placement Terakhir)</p>
							<p class="text-xl font-bold text-primary-ink">{status.placement_level}</p>
							{#if status.placement_completed_at}
								<p class="text-xs text-muted-foreground">
									Diselesaikan pada {formatAttemptDate(status.placement_completed_at)}
								</p>
							{/if}
						</div>
						{#if status.latest_completed_attempt_id}
							<Button
								variant="outline"
								size="sm"
								href={resolve(
									`/jlpt/placement/results/${status.latest_completed_attempt_id}` as Pathname
								)}
							>
								Lihat Hasil Terakhir
							</Button>
						{/if}
					</div>
				{/if}

				<div class="space-y-2 text-sm text-muted-foreground">
					<p>
						Tahap yang tersedia: <strong>
							{status.available_stages.map((s) => (s === 'kana' ? 'Kana' : s)).join(' → ')}
						</strong>
					</p>
					<ul class="list-disc space-y-1 pl-5 text-xs">
						<li>Setiap tahap terdiri dari 8–10 soal campuran.</li>
						<li>Jika skor tahap ≥ 70%, Anda otomatis naik ke tahap berikutnya.</li>
						<li>
							Hasil hanya berupa rekomendasi kursus & modul lemah (tidak mengubah progres lesson).
						</li>
						<li>
							Placement Test dapat diulang kembali setelah cooldown <strong>7 hari</strong>
							.
						</li>
					</ul>
				</div>

				<div class="flex flex-wrap items-center justify-between gap-3 pt-2">
					{#if status.in_progress_attempt_id}
						<Button disabled={starting} onclick={() => void handleStartOrResume()} class="gap-1.5">
							<Play class="size-4" />
							{starting ? 'Memuat...' : 'Lanjutkan Placement Test'}
						</Button>
					{:else if status.can_start}
						<Button disabled={starting} onclick={() => void handleStartOrResume()} class="gap-1.5">
							<Play class="size-4" />
							{starting
								? 'Menyiapkan Tahap Kana...'
								: status.placement_level
									? 'Ulangi Placement Test'
									: 'Mulai Placement Test (Gratis)'}
						</Button>
					{:else}
						<div class="flex flex-wrap items-center gap-3">
							<Button disabled class="gap-1.5">
								<Clock class="size-4" />
								Cooldown 7 Hari ({formatCooldownRemaining(status.cooldown_remaining_seconds)})
							</Button>
							{#if status.next_available_at}
								<span class="text-xs text-muted-foreground">
									Tersedia lagi pada {formatAttemptDate(status.next_available_at)}
								</span>
							{/if}
						</div>
					{/if}
				</div>
			</Card.Content>
		</Card.Root>
	{/if}
</div>
