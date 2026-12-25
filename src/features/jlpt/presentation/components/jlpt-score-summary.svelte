<script lang="ts">
	import { Badge } from '$lib/components/ui/badge/index.js';
	import * as Card from '$lib/components/ui/card/index.js';
	import type { JlptAttemptResultSummary, JlptLevel } from '../../domain/entities/jlpt.entity';
	import { formatAttemptDate } from '../models/jlpt-exam.model';
	import { Award, CircleCheck as CheckCircle2, Info, Repeat, Sparkles, CircleX as XCircle } from '@lucide/svelte';

	interface Props {
		level: JlptLevel;
		packageTitle: string;
		result: JlptAttemptResultSummary;
	}

	let { level, packageTitle, result }: Props = $props();

	const accuracyPercent = $derived(
		result.total_questions > 0
			? Math.round((result.correct_count / result.total_questions) * 100)
			: 0
	);
</script>

<Card.Root
	class="overflow-hidden border-2 {result.estimated_passed
		? 'border-emerald-300 dark:border-emerald-800'
		: 'border-rose-300 dark:border-rose-800'}"
>
	<Card.Header class="border-b border-border/60 bg-muted/20 pb-5">
		<div class="flex flex-wrap items-start justify-between gap-4">
			<div class="space-y-1.5">
				<div class="flex flex-wrap items-center gap-2">
					<Badge variant="outline" class="font-bold">JLPT {level}</Badge>
					{#if result.is_first_attempt}
						<Badge
							variant="outline"
							class="gap-1 border-sky-300 bg-sky-50 text-sky-800 dark:border-sky-800 dark:bg-sky-950/40 dark:text-sky-300"
						>
							<Sparkles class="size-3" />
							Attempt Pertama
						</Badge>
					{:else}
						<Badge variant="secondary" class="gap-1">
							<Repeat class="size-3" />
							Pengulangan (Attempt #{result.attempt_number})
						</Badge>
					{/if}
					<Badge variant="outline" class="gap-1 text-xs">
						<Info class="size-3" />
						Skor Estimasi
					</Badge>
				</div>
				<h2 class="text-xl font-bold tracking-tight text-foreground sm:text-2xl">
					{packageTitle}
				</h2>
				<p class="text-xs text-muted-foreground">
					Selesai pada {formatAttemptDate(result.submitted_at)} · Benar {result.correct_count} dari {result.total_questions}
					soal ({accuracyPercent}%)
				</p>
			</div>

			<div class="flex flex-col items-start gap-1.5 sm:items-end">
				<div class="flex items-baseline gap-1.5">
					<span class="text-4xl font-extrabold tracking-tight text-foreground tabular-nums">
						{result.estimated_total_score}
					</span>
					<span class="text-sm font-medium text-muted-foreground">/ {result.max_total_score}</span>
				</div>
				{#if result.estimated_passed}
					<Badge
						class="gap-1.5 bg-emerald-600 px-3 py-1 text-xs font-semibold text-white hover:bg-emerald-600"
					>
						<CheckCircle2 class="size-3.5" />
						Estimasi Lulus
					</Badge>
				{:else}
					<Badge variant="destructive" class="gap-1.5 px-3 py-1 text-xs font-semibold">
						<XCircle class="size-3.5" />
						Estimasi Belum Lulus
					</Badge>
				{/if}
			</div>
		</div>
	</Card.Header>

	<Card.Content class="space-y-5 pt-6">
		<!-- Pass criteria breakdown -->
		<div class="grid grid-cols-1 gap-3 sm:grid-cols-2">
			<div class="flex items-center justify-between rounded-xl border border-border bg-card p-3.5">
				<div class="space-y-0.5">
					<p class="text-xs font-medium text-muted-foreground">Syarat Total Skor (Estimasi)</p>
					<p class="text-sm font-semibold text-foreground">
						{result.estimated_total_score} / min. {result.total_pass_mark}
					</p>
				</div>
				{#if result.passed_total}
					<CheckCircle2 class="size-5 text-emerald-600" aria-label="Memenuhi batas total" />
				{:else}
					<XCircle class="size-5 text-destructive" aria-label="Belum memenuhi batas total" />
				{/if}
			</div>

			<div class="flex items-center justify-between rounded-xl border border-border bg-card p-3.5">
				<div class="space-y-0.5">
					<p class="text-xs font-medium text-muted-foreground">Syarat Minimum per Section</p>
					<p class="text-sm font-semibold text-foreground">
						{result.all_sections_passed
							? 'Semua section terpenuhi'
							: 'Ada section di bawah batas minimum'}
					</p>
				</div>
				{#if result.all_sections_passed}
					<CheckCircle2 class="size-5 text-emerald-600" aria-label="Semua section lulus" />
				{:else}
					<XCircle class="size-5 text-destructive" aria-label="Ada section tidak lulus" />
				{/if}
			</div>
		</div>

		<!-- Per scored section bars (N1-N3: 3x60, N4-N5: 120+60) -->
		<div class="space-y-3">
			<h3 class="flex items-center gap-1.5 text-sm font-semibold text-foreground">
				<Award class="size-4 text-primary-ink" />
				Rincian Skor Estimasi per Section Berskor
			</h3>
			<div class="grid grid-cols-1 gap-3 md:grid-cols-2 lg:grid-cols-3">
				{#each result.section_scores as sec (sec.section_code)}
					{@const pct =
						sec.max_score > 0
							? Math.min(100, Math.round((sec.scaled_score / sec.max_score) * 100))
							: 0}
					<div class="space-y-2 rounded-xl border border-border bg-card p-4">
						<div class="flex items-start justify-between gap-2">
							<p class="text-xs font-semibold text-foreground">{sec.title}</p>
							{#if sec.passed_min}
								<Badge
									variant="outline"
									class="shrink-0 border-emerald-300 bg-emerald-50 text-[10px] text-emerald-800 dark:border-emerald-800 dark:bg-emerald-950/40 dark:text-emerald-300"
								>
									Lulus Min.
								</Badge>
							{:else}
								<Badge variant="destructive" class="shrink-0 text-[10px]">
									&lt; Min. {sec.min_pass_score}
								</Badge>
							{/if}
						</div>

						<div class="flex items-baseline justify-between">
							<span class="text-2xl font-bold text-foreground tabular-nums">
								{sec.scaled_score}
								<span class="text-xs font-normal text-muted-foreground">/ {sec.max_score}</span>
							</span>
							<span class="text-xs text-muted-foreground">
								Min. lulus: {sec.min_pass_score}
							</span>
						</div>

						<div class="h-2 w-full overflow-hidden rounded-full bg-muted">
							<div
								class="h-full transition-all {sec.passed_min ? 'bg-emerald-500' : 'bg-rose-500'}"
								style:width={`${pct}%`}
							></div>
						</div>

						<p class="text-[11px] text-muted-foreground">
							Benar {sec.correct_count}/{sec.total_questions} soal
						</p>
					</div>
				{/each}
			</div>
		</div>

		<p class="rounded-lg bg-muted/40 px-3.5 py-2.5 text-xs text-muted-foreground">
			<strong>Catatan Estimasi:</strong>
			Skor di atas adalah
			<em>estimasi</em>
			berbasis konversi linear ke skala resmi JLPT (0–180). Ujian JLPT resmi menggunakan penyetaraan statistik
			(IRT).
		</p>
	</Card.Content>
</Card.Root>
