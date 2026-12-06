<script lang="ts">
	import { Badge } from '$lib/components/ui/badge/index.js';
	import { Button } from '$lib/components/ui/button/index.js';
	import * as Card from '$lib/components/ui/card/index.js';
	import { cn } from '$lib/utils.js';
	import type { ReadingQuestion } from '../../domain/entities/reading.entity';
	import { gradeReadingQuiz } from '../models/reading-reader.model';
	import { CheckCircle2, ClipboardCheck, RotateCcw, XCircle } from 'lucide-svelte';

	interface Props {
		questions: ReadingQuestion[];
		onComplete?: (scorePercent: number) => void;
	}

	let { questions, onComplete }: Props = $props();

	let selectedByQuestionId = $state<Record<string, number>>({});
	let submitted = $state(false);
	let notifiedComplete = $state(false);

	const grade = $derived(gradeReadingQuiz(questions, selectedByQuestionId));

	function handleSelectOption(questionId: string, optionIndex: number) {
		if (submitted) return;
		selectedByQuestionId = {
			...selectedByQuestionId,
			[questionId]: optionIndex
		};
	}

	function handleSubmit() {
		if (!grade.allAnswered || submitted) return;
		submitted = true;
		if (!notifiedComplete) {
			notifiedComplete = true;
			onComplete?.(grade.percent);
		}
	}

	function handleReset() {
		selectedByQuestionId = {};
		submitted = false;
	}
</script>

{#if questions.length > 0}
	<Card.Root data-reading-quiz>
		<Card.Header class="flex flex-row flex-wrap items-center justify-between gap-3 border-b pb-4">
			<div>
				<Card.Title class="flex items-center gap-2 text-lg">
					<ClipboardCheck class="size-5 text-primary" aria-hidden="true" />
					Soal Pemahaman ({questions.length})
				</Card.Title>
				<Card.Description>
					Jawab semua soal berdasarkan bacaan di atas untuk memeriksa pemahaman dan mencatat XP.
				</Card.Description>
			</div>

			{#if submitted}
				<Badge
					variant="outline"
					class="border-emerald-200 bg-emerald-50 px-3 py-1 text-xs font-bold text-emerald-800 dark:border-emerald-900 dark:bg-emerald-950/40 dark:text-emerald-200"
					data-quiz-score
				>
					Skor: {grade.correct}/{grade.total} ({grade.percent}%)
				</Badge>
			{/if}
		</Card.Header>

		<Card.Content class="flex flex-col gap-6 pt-6">
			{#each questions as question, qIndex (question.id)}
				{@const qGrade = grade.perQuestion[question.id]}
				{@const selected = selectedByQuestionId[question.id]}
				<div class="flex flex-col gap-3 rounded-xl border bg-muted/20 p-4" data-reading-question={question.id}>
					<div class="flex items-start justify-between gap-3">
						<p class="text-sm font-semibold text-foreground sm:text-base">
							<span class="mr-1.5 font-mono text-xs text-muted-foreground">{qIndex + 1}.</span>
							{question.prompt_text}
						</p>
						{#if submitted && qGrade}
							{#if qGrade.isCorrect}
								<Badge class="shrink-0 gap-1 bg-emerald-600 text-white">
									<CheckCircle2 class="size-3" />
									Benar
								</Badge>
							{:else}
								<Badge variant="destructive" class="shrink-0 gap-1">
									<XCircle class="size-3" />
									Salah
								</Badge>
							{/if}
						{/if}
					</div>

					<div class="grid grid-cols-1 gap-2 sm:grid-cols-2" role="radiogroup" aria-label={`Pilihan soal ${qIndex + 1}`}>
						{#each question.options as option, optIndex (optIndex)}
							{@const isSelected = selected === optIndex}
							{@const isCorrectOption = submitted && optIndex === question.correct_index}
							{@const isWrongSelected = submitted && isSelected && optIndex !== question.correct_index}
							<button
								type="button"
								role="radio"
								aria-checked={isSelected}
								disabled={submitted}
								onclick={() => handleSelectOption(question.id, optIndex)}
								class={cn(
									'flex items-center gap-2.5 rounded-lg border px-3.5 py-2.5 text-left text-sm transition',
									isCorrectOption
										? 'border-emerald-500 bg-emerald-50 font-semibold text-emerald-950 dark:bg-emerald-950/50 dark:text-emerald-100'
										: isWrongSelected
											? 'border-rose-500 bg-rose-50 font-semibold text-rose-950 dark:bg-rose-950/50 dark:text-rose-100'
											: isSelected
												? 'border-primary bg-primary/10 font-semibold text-foreground'
												: 'border-border bg-card text-foreground hover:border-primary/40 hover:bg-muted/40'
								)}
							>
								<span
									class="inline-flex size-5 shrink-0 items-center justify-center rounded-full border text-[11px] font-bold"
								>
									{String.fromCharCode(65 + optIndex)}
								</span>
								<span>{option.label}</span>
							</button>
						{/each}
					</div>

					{#if submitted && question.explanation}
						<div
							class="rounded-lg border border-border/70 bg-background px-3.5 py-2.5 text-xs leading-relaxed text-muted-foreground"
							data-question-explanation
						>
							<strong class="font-semibold text-foreground">Pembahasan:</strong>
							{question.explanation}
						</div>
					{/if}
				</div>
			{/each}

			<div class="flex flex-wrap items-center justify-between gap-3 pt-1">
				<span class="text-xs text-muted-foreground tabular-nums">
					Terjawab: {grade.answered} / {grade.total}
				</span>
				<div class="flex items-center gap-2">
					{#if submitted}
						<Button type="button" variant="outline" onclick={handleReset} class="gap-1.5">
							<RotateCcw class="size-4" />
							Coba Lagi
						</Button>
					{:else}
						<Button type="button" disabled={!grade.allAnswered} onclick={handleSubmit}>
							Periksa Jawaban
						</Button>
					{/if}
				</div>
			</div>
		</Card.Content>
	</Card.Root>
{/if}
