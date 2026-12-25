<script lang="ts">
	import { resolve } from '$app/paths';
	import type { Pathname } from '$app/types';
	import DOMPurify from 'isomorphic-dompurify';
	import { Badge } from '$lib/components/ui/badge/index.js';
	import { Button } from '$lib/components/ui/button/index.js';
	import * as Card from '$lib/components/ui/card/index.js';
	import {
		getMondaiMeta,
		type JlptAttemptDetailData,
		type JlptStudentStimulusGroup
	} from '../../domain/entities/jlpt.entity';
	import JlptNarabekaeDisplay from '../components/jlpt-narabekae-display.svelte';
	import JlptScoreSummary from '../components/jlpt-score-summary.svelte';
	import JlptStimulusPanel from '../components/jlpt-stimulus-panel.svelte';
	import {
		ArrowLeft,
		ChartColumn as BarChart3,
		BookBookmark as BookMarked,
		CircleCheck as CheckCircle2,
		RotateCcw,
		Volume2,
		CircleX as XCircle
	} from '@lucide/svelte';

	interface Props {
		detail: JlptAttemptDetailData;
	}

	let { detail }: Props = $props();

	let selectedSessionIdx = $state(0);
	let filterMode = $state<'all' | 'incorrect'>('all');

	const reviewSessions = $derived(detail.review_sessions ?? []);
	const activeReviewSession = $derived(reviewSessions[selectedSessionIdx] ?? null);
	const stimulusMap = $derived(
		new Map<string, JlptStudentStimulusGroup>(
			(activeReviewSession?.stimulus_groups ?? []).map((sg) => [sg.id, sg])
		)
	);
	const filteredQuestions = $derived(
		(activeReviewSession?.questions ?? []).filter((q) =>
			filterMode === 'incorrect' ? !q.is_correct : true
		)
	);

	function sanitizeHtml(html: string): string {
		return DOMPurify.sanitize(html);
	}
</script>

<div class="mx-auto flex max-w-5xl flex-col gap-6 px-4 py-6 sm:px-6 sm:py-8 lg:px-8">
	<div class="flex flex-wrap items-center justify-between gap-2">
		<Button
			variant="ghost"
			size="sm"
			href={resolve('/jlpt')}
			class="-ml-2 gap-1.5 text-muted-foreground"
		>
			<ArrowLeft class="size-4" />
			Kembali ke Katalog Simulasi JLPT
		</Button>
		<div class="flex flex-wrap items-center gap-2">
			<Button variant="outline" size="sm" href={resolve('/jlpt/mistakes')} class="gap-1.5">
				<BookMarked class="size-3.5" />
				Bank Soal Salah
			</Button>
			<Button variant="outline" size="sm" href={resolve('/jlpt/analysis')} class="gap-1.5">
				<BarChart3 class="size-3.5" />
				Analisis Kelemahan
			</Button>
			<Button
				variant="outline"
				size="sm"
				href={resolve(`/jlpt/mock/${detail.attempt.package_id}` as Pathname)}
				class="gap-1.5"
			>
				<RotateCcw class="size-3.5" />
				Detail Paket & Ulangi
			</Button>
		</div>
	</div>

	{#if detail.result}
		<JlptScoreSummary
			level={detail.attempt.level}
			packageTitle={detail.attempt.package_title}
			result={detail.result}
		/>
	{/if}

	<!-- Question-by-question Post-Submit Review -->
	{#if reviewSessions.length > 0}
		<section class="space-y-4">
			<div class="flex flex-wrap items-center justify-between gap-3">
				<h2 class="text-lg font-bold text-foreground">Pembahasan Soal</h2>
				<div class="flex items-center gap-2">
					<Button
						size="sm"
						variant={filterMode === 'all' ? 'default' : 'outline'}
						onclick={() => (filterMode = 'all')}
					>
						Semua Soal
					</Button>
					<Button
						size="sm"
						variant={filterMode === 'incorrect' ? 'default' : 'outline'}
						onclick={() => (filterMode = 'incorrect')}
					>
						Hanya yang Salah
					</Button>
				</div>
			</div>

			<!-- Session Tabs -->
			<div class="flex flex-wrap gap-2">
				{#each reviewSessions as sess, idx (sess.session_attempt_id)}
					<Button
						type="button"
						size="sm"
						variant={selectedSessionIdx === idx ? 'default' : 'outline'}
						onclick={() => (selectedSessionIdx = idx)}
					>
						Sesi {idx + 1}: {sess.title}
					</Button>
				{/each}
			</div>

			{#if filteredQuestions.length === 0}
				<Card.Root class="border-dashed">
					<Card.Content class="p-8 text-center text-sm text-muted-foreground">
						Tidak ada soal yang salah pada sesi ini. Kerja bagus!
					</Card.Content>
				</Card.Root>
			{:else}
				<div class="space-y-4">
					{#each filteredQuestions as q (q.question_id)}
						{@const mondai = getMondaiMeta(q.mondai_type)}
						{@const stimulus = q.stimulus_group_id ? stimulusMap.get(q.stimulus_group_id) : null}
						<Card.Root
							class="border-l-4 {q.is_correct ? 'border-l-emerald-500' : 'border-l-rose-500'}"
						>
							<Card.Header class="pb-3">
								<div class="flex flex-wrap items-center justify-between gap-2">
									<div class="flex flex-wrap items-center gap-2">
										<Badge variant="outline">Soal #{q.order_index + 1}</Badge>
										<Badge variant="secondary">{mondai.label}</Badge>
									</div>
									{#if q.is_correct}
										<Badge
											variant="outline"
											class="gap-1 border-emerald-300 bg-emerald-50 text-emerald-800 dark:border-emerald-800 dark:bg-emerald-950/40 dark:text-emerald-300"
										>
											<CheckCircle2 class="size-3.5" />
											Benar
										</Badge>
									{:else}
										<Badge variant="destructive" class="gap-1">
											<XCircle class="size-3.5" />
											{q.selected_index === null ? 'Tidak Dijawab' : 'Salah'}
										</Badge>
									{/if}
								</div>
							</Card.Header>

							<Card.Content class="space-y-4">
								{#if stimulus}
									<JlptStimulusPanel {stimulus} allowAudioReplay={true} />
								{/if}

								{#if q.audio_url}
									<div
										class="flex items-center gap-2 rounded-lg border border-border bg-muted/20 p-3"
									>
										<Volume2 class="size-4 shrink-0 text-primary-ink" />
										<audio controls src={q.audio_url} class="h-8 flex-1"></audio>
									</div>
								{/if}

								{#if q.image_url}
									<img
										src={q.image_url}
										alt="Gambar soal"
										class="max-h-64 rounded-lg border border-border object-contain"
									/>
								{/if}

								{#if q.prompt_html}
									<div class="prose prose-sm dark:prose-invert max-w-none text-foreground">
										<!-- eslint-disable-next-line svelte/no-at-html-tags -->
										{@html sanitizeHtml(q.prompt_html)}
									</div>
								{:else}
									<p class="text-sm font-medium text-foreground">{q.prompt_text}</p>
								{/if}

								{#if q.narabekae_slots}
									<JlptNarabekaeDisplay
										slots={q.narabekae_slots}
										starAnswerLabel={q.options[q.correct_index]?.label || ''}
									/>
								{/if}

								<!-- Options with correct & user selection highlight -->
								<div class="space-y-2">
									{#each q.options as opt (opt.index)}
										{@const isCorrectOpt = opt.index === q.correct_index}
										{@const isUserChoice = opt.index === q.selected_index}
										<div
											class="flex items-start justify-between gap-3 rounded-lg border px-3.5 py-2.5 text-sm {isCorrectOpt
												? 'border-emerald-400 bg-emerald-50/70 dark:border-emerald-800 dark:bg-emerald-950/30'
												: isUserChoice
													? 'border-rose-400 bg-rose-50/70 dark:border-rose-800 dark:bg-rose-950/30'
													: 'border-border bg-card'}"
										>
											<div class="flex items-start gap-2.5">
												<span class="font-bold text-muted-foreground">{opt.index + 1}.</span>
												<div class="space-y-1.5">
													{#if opt.label}
														<span class="text-foreground">{opt.label}</span>
													{/if}
													{#if opt.image_url}
														<img
															src={opt.image_url}
															alt={`Opsi ${opt.index + 1}`}
															class="max-h-28 rounded border border-border object-contain"
														/>
													{/if}
													{#if opt.audio_url}
														<audio controls src={opt.audio_url} class="h-8 w-64"></audio>
													{/if}
												</div>
											</div>
											<div class="shrink-0 text-xs font-semibold">
												{#if isCorrectOpt && isUserChoice}
													<span class="text-emerald-700 dark:text-emerald-300">
														Jawaban Anda (Benar)
													</span>
												{:else if isCorrectOpt}
													<span class="text-emerald-700 dark:text-emerald-300">Jawaban Benar</span>
												{:else if isUserChoice}
													<span class="text-rose-700 dark:text-rose-300">Jawaban Anda</span>
												{/if}
											</div>
										</div>
									{/each}
								</div>

								{#if q.audio_script && q.audio_script.length > 0}
									<div
										class="space-y-1.5 rounded-lg border border-border bg-muted/20 p-3.5 text-xs"
									>
										<p class="font-semibold text-foreground">Transkrip Audio (Choukai)</p>
										{#each q.audio_script as turn, tIdx (tIdx)}
											<p class="text-muted-foreground">
												<strong class="text-foreground">{turn.speaker}:</strong>
												{turn.text}
											</p>
										{/each}
									</div>
								{/if}

								{#if q.explanation_html}
									<div
										class="space-y-1 rounded-lg border border-sky-200 bg-sky-50/50 p-3.5 text-xs dark:border-sky-900 dark:bg-sky-950/20"
									>
										<p class="font-semibold text-sky-900 dark:text-sky-200">Pembahasan</p>
										<div class="prose prose-xs dark:prose-invert max-w-none text-foreground">
											<!-- eslint-disable-next-line svelte/no-at-html-tags -->
											{@html sanitizeHtml(q.explanation_html)}
										</div>
									</div>
								{/if}
							</Card.Content>
						</Card.Root>
					{/each}
				</div>
			{/if}
		</section>
	{/if}
</div>
