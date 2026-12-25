<script lang="ts">
	import { Badge } from '$lib/components/ui/badge/index.js';
	import { Button } from '$lib/components/ui/button/index.js';
	import * as Card from '$lib/components/ui/card/index.js';
	import { cn } from '$lib/utils.js';
	import {
	checkJlptGrammarStarUseCase
} from '$dependencies/jlpt.dependency';
	import type { GrammarExample } from '../../domain/entities/grammar.entity';
	import {
		buildJlptStarQuestions,
		buildSentenceOrderQuestions,
		evaluateJlptStarAnswer,
		evaluateSentenceOrderAnswer,
		type GrammarChip
	} from '../models/grammar-exercise.model';
	import {
		ArrowRight,
		CircleCheck as CheckCircle2,
		Puzzle,
		RotateCcw,
		Sparkles,
		Star,
		CircleX as XCircle
	} from '@lucide/svelte';

	interface Props {
		grammarPointId?: string;
		examples: GrammarExample[];
		onPracticeComplete?: () => void;
		onQuestionSolved?: (type: 'sentence_order' | 'grammar_star', attempts: number) => void;
	}

	let { grammarPointId, examples, onPracticeComplete, onQuestionSolved }: Props = $props();

	let round = $state(0);
	const orderQuestions = $derived(buildSentenceOrderQuestions(examples, String(round)));
	const starQuestions = $derived(buildJlptStarQuestions(examples, String(round)));

	let activeMode = $state<'order' | 'star'>('order');

	// Sentence Order state
	let orderIndex = $state(0);
	let selectedOrderChipIds = $state<string[]>([]);
	let orderChecked = $state<'idle' | 'correct' | 'incorrect'>('idle');
	let orderCompleted = $state(false);
	let orderAttempts = 0;

	// JLPT Star state
	let starIndex = $state(0);
	let starSlotChipIds = $state<(string | null)[]>([null, null, null, null]);
	let starChecked = $state<'idle' | 'correct' | 'incorrect'>('idle');
	let starChecking = $state(false);
	let starCompleted = $state(false);
	let starAttempts = 0;

	let notifiedPracticeComplete = $state(false);

	const currentOrderQuestion = $derived(orderQuestions[orderIndex] ?? null);
	const currentStarQuestion = $derived(starQuestions[starIndex] ?? null);

	const selectedOrderChips = $derived.by(() => {
		if (!currentOrderQuestion) return [] as GrammarChip[];
		const byId = new Map(currentOrderQuestion.chips.map((chip) => [chip.id, chip]));
		return selectedOrderChipIds
			.map((id) => byId.get(id))
			.filter((chip): chip is GrammarChip => Boolean(chip));
	});

	const starPlacedChips = $derived.by(() => {
		if (!currentStarQuestion) return [null, null, null, null] as (GrammarChip | null)[];
		const byId = new Map(currentStarQuestion.chips.map((chip) => [chip.id, chip]));
		return starSlotChipIds.map((id) => (id ? (byId.get(id) ?? null) : null));
	});

	function triggerCompleteOnce() {
		if (!notifiedPracticeComplete) {
			notifiedPracticeComplete = true;
			onPracticeComplete?.();
		}
	}

	function handlePickOrderChip(chipId: string) {
		if (orderChecked === 'correct') return;
		if (selectedOrderChipIds.includes(chipId)) return;
		selectedOrderChipIds = [...selectedOrderChipIds, chipId];
		orderChecked = 'idle';
	}

	function handleRemoveOrderChip(chipId: string) {
		if (orderChecked === 'correct') return;
		selectedOrderChipIds = selectedOrderChipIds.filter((id) => id !== chipId);
		orderChecked = 'idle';
	}

	function handleCheckOrder() {
		if (!currentOrderQuestion || orderChecked === 'correct') return;
		const texts = selectedOrderChips.map((chip) => chip.text);
		const ok = evaluateSentenceOrderAnswer(texts, currentOrderQuestion.expectedTokens);
		orderChecked = ok ? 'correct' : 'incorrect';
		orderAttempts += 1;
		if (ok) onQuestionSolved?.('sentence_order', orderAttempts);
		if (ok && orderIndex === orderQuestions.length - 1) {
			orderCompleted = true;
			triggerCompleteOnce();
		}
	}

	function handleNextOrder() {
		if (orderIndex + 1 < orderQuestions.length) {
			orderIndex += 1;
			orderAttempts = 0;
			selectedOrderChipIds = [];
			orderChecked = 'idle';
		}
	}

	function handleResetOrder() {
		orderIndex = 0;
		selectedOrderChipIds = [];
		orderChecked = 'idle';
		orderCompleted = false;
		orderAttempts = 0;
		round += 1;
	}

	function handlePickStarChip(chipId: string) {
		if (starChecked === 'correct') return;
		if (starSlotChipIds.includes(chipId)) return;
		const emptySlot = starSlotChipIds.findIndex((id) => id === null);
		if (emptySlot === -1) return;
		const next = [...starSlotChipIds];
		next[emptySlot] = chipId;
		starSlotChipIds = next;
		starChecked = 'idle';
	}

	function handleClearStarSlot(slotIndex: number) {
		if (starChecked === 'correct') return;
		const next = [...starSlotChipIds];
		next[slotIndex] = null;
		starSlotChipIds = next;
		starChecked = 'idle';
	}

	async function handleCheckStar() {
		if (!currentStarQuestion || starChecking || starChecked === 'correct') return;
		const placedTexts = starPlacedChips.map((chip) => chip?.text ?? null);
		const evaluation = evaluateJlptStarAnswer(
			placedTexts,
			currentStarQuestion.expectedWindow,
			currentStarQuestion.starPosition
		);
		let isCorrect = evaluation.allCorrect;

		if (grammarPointId && placedTexts.every((t): t is string => t !== null)) {
			starChecking = true;
			try {
				const res = await checkJlptGrammarStarUseCase.exec(
					grammarPointId,
					currentStarQuestion.exampleId,
					placedTexts
				);
				isCorrect = res.is_correct;
			} catch {
				// Keep local feedback usable if server check fails transiently.
			} finally {
				starChecking = false;
			}
		}

		starChecked = isCorrect ? 'correct' : 'incorrect';
		starAttempts += 1;
		if (isCorrect) onQuestionSolved?.('grammar_star', starAttempts);
		if (isCorrect && starIndex === starQuestions.length - 1) {
			starCompleted = true;
			triggerCompleteOnce();
		}
	}

	function handleNextStar() {
		if (starIndex + 1 < starQuestions.length) {
			starIndex += 1;
			starAttempts = 0;
			starSlotChipIds = [null, null, null, null];
			starChecked = 'idle';
		}
	}

	function handleResetStar() {
		starIndex = 0;
		starSlotChipIds = [null, null, null, null];
		starChecked = 'idle';
		starCompleted = false;
		starAttempts = 0;
		round += 1;
	}

	const hasAnyExercise = $derived(orderQuestions.length > 0 || starQuestions.length > 0);
</script>

{#if hasAnyExercise}
	<Card.Root data-grammar-exercises>
		<Card.Header
			class="flex flex-col gap-3 border-b pb-4 sm:flex-row sm:items-center sm:justify-between"
		>
			<div>
				<Card.Title class="flex items-center gap-2 text-lg">
					<Puzzle class="size-5 text-primary-ink" aria-hidden="true" />
					Latihan Pola Kalimat
				</Card.Title>
				<Card.Description>
					Susun kalimat dari potongan kata dan coba soal ★ gaya JLPT. Selesaikan latihan untuk +2 XP
					harian.
				</Card.Description>
			</div>

			<div
				class="inline-flex rounded-xl border bg-muted/40 p-1"
				role="tablist"
				aria-label="Mode latihan bunpou"
			>
				<button
					type="button"
					role="tab"
					disabled={orderQuestions.length === 0}
					aria-selected={activeMode === 'order'}
					onclick={() => (activeMode = 'order')}
					class={cn(
						'inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors disabled:opacity-40',
						activeMode === 'order'
							? 'bg-primary text-primary-foreground shadow-xs'
							: 'text-muted-foreground hover:text-foreground'
					)}
				>
					<Puzzle class="size-3.5" aria-hidden="true" />
					Susun Kalimat ({orderQuestions.length})
				</button>
				<button
					type="button"
					role="tab"
					disabled={starQuestions.length === 0}
					aria-selected={activeMode === 'star'}
					onclick={() => (activeMode = 'star')}
					class={cn(
						'inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors disabled:opacity-40',
						activeMode === 'star'
							? 'bg-primary text-primary-foreground shadow-xs'
							: 'text-muted-foreground hover:text-foreground'
					)}
				>
					<Star class="size-3.5" aria-hidden="true" />
					Soal ★ JLPT ({starQuestions.length})
				</button>
			</div>
		</Card.Header>

		<Card.Content class="pt-6">
			{#if activeMode === 'order' && currentOrderQuestion}
				<div class="flex flex-col gap-5" data-exercise-mode="order">
					<div class="flex items-center justify-between gap-2">
						<Badge variant="outline" class="text-xs font-semibold tabular-nums">
							Soal {orderIndex + 1} / {orderQuestions.length}
						</Badge>
						<Button
							type="button"
							variant="ghost"
							size="sm"
							onclick={handleResetOrder}
							class="h-7 gap-1 text-xs"
						>
							<RotateCcw class="size-3.5" />
							Acak Ulang
						</Button>
					</div>

					<div class="rounded-xl border bg-muted/30 p-4">
						<p class="text-[11px] font-semibold tracking-wider text-muted-foreground uppercase">
							Terjemahkan &amp; susun kalimat Jepang yang tepat
						</p>
						<p class="mt-1.5 text-base font-semibold text-foreground">
							{currentOrderQuestion.indonesian}
						</p>
					</div>

					<!-- Selected chips tray -->
					<div
						class="min-h-16 rounded-xl border-2 border-dashed border-border bg-background p-3"
						aria-label="Susunan kalimat Anda"
						data-order-answer-tray
					>
						{#if selectedOrderChips.length === 0}
							<p class="py-2 text-center text-xs text-muted-foreground">
								Klik potongan kata di bawah untuk menyusun kalimat secara berurutan.
							</p>
						{:else}
							<div class="flex flex-wrap gap-2">
								{#each selectedOrderChips as chip (chip.id)}
									<button
										type="button"
										onclick={() => handleRemoveOrderChip(chip.id)}
										class="rounded-lg border border-primary/40 bg-primary/10 px-3 py-1.5 text-sm font-semibold text-foreground transition hover:bg-primary/20"
										lang="ja"
									>
										{chip.text}
									</button>
								{/each}
							</div>
						{/if}
					</div>

					<!-- Available chips pool -->
					<div class="flex flex-wrap gap-2" data-order-chip-pool>
						{#each currentOrderQuestion.chips as chip (chip.id)}
							{@const used = selectedOrderChipIds.includes(chip.id)}
							<button
								type="button"
								disabled={used || orderChecked === 'correct'}
								onclick={() => handlePickOrderChip(chip.id)}
								class={cn(
									'rounded-lg border px-3 py-1.5 text-sm font-medium transition',
									used
										? 'border-dashed border-border bg-muted/40 text-muted-foreground/40'
										: 'border-border bg-card text-foreground hover:border-primary/50 hover:bg-primary/5'
								)}
								lang="ja"
							>
								{chip.text}
							</button>
						{/each}
					</div>

					{#if orderChecked === 'correct'}
						<div
							class="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-emerald-200 bg-emerald-50/80 p-3.5 text-sm text-emerald-900 dark:border-emerald-900 dark:bg-emerald-950/40 dark:text-emerald-200"
							role="status"
							data-order-feedback="correct"
						>
							<div class="flex items-center gap-2 font-semibold">
								<CheckCircle2 class="size-4 shrink-0" />
								<span>Benar! {currentOrderQuestion.expectedTokens.join('')}</span>
							</div>
							{#if orderIndex + 1 < orderQuestions.length}
								<Button type="button" size="sm" onclick={handleNextOrder} class="gap-1.5">
									Soal Berikutnya
									<ArrowRight class="size-3.5" />
								</Button>
							{:else if orderCompleted}
								<Badge class="gap-1 bg-emerald-600 text-white">
									<Sparkles class="size-3" />
									Semua soal selesai!
								</Badge>
							{/if}
						</div>
					{:else if orderChecked === 'incorrect'}
						<div
							class="flex items-center gap-2 rounded-xl border border-rose-200 bg-rose-50/80 p-3.5 text-sm text-rose-900 dark:border-rose-900 dark:bg-rose-950/40 dark:text-rose-200"
							role="status"
							data-order-feedback="incorrect"
						>
							<XCircle class="size-4 shrink-0" />
							<span>Urutan belum tepat. Klik chip di atas untuk menghapus lalu susun kembali.</span>
						</div>
					{/if}

					<div class="flex flex-wrap items-center justify-end gap-2">
						<Button
							type="button"
							variant="outline"
							disabled={selectedOrderChipIds.length === 0 || orderChecked === 'correct'}
							onclick={() => {
								selectedOrderChipIds = [];
								orderChecked = 'idle';
							}}
						>
							Bersihkan
						</Button>
						<Button
							type="button"
							disabled={selectedOrderChipIds.length === 0 || orderChecked === 'correct'}
							onclick={handleCheckOrder}
						>
							Periksa Jawaban
						</Button>
					</div>
				</div>
			{:else if activeMode === 'star' && currentStarQuestion}
				<div class="flex flex-col gap-5" data-exercise-mode="star">
					<div class="flex items-center justify-between gap-2">
						<Badge variant="outline" class="text-xs font-semibold tabular-nums">
							Soal ★ {starIndex + 1} / {starQuestions.length}
						</Badge>
						<Button
							type="button"
							variant="ghost"
							size="sm"
							onclick={handleResetStar}
							class="h-7 gap-1 text-xs"
						>
							<RotateCcw class="size-3.5" />
							Acak Ulang
						</Button>
					</div>

					<div class="space-y-3 rounded-xl border bg-muted/30 p-4">
						<p class="text-[11px] font-semibold tracking-wider text-muted-foreground uppercase">
							Susun 4 potongan ke dalam kotak untuk menemukan isi posisi ★
						</p>
						<p class="text-sm text-muted-foreground">{currentStarQuestion.indonesian}</p>

						<div
							class="flex flex-wrap items-center gap-2 text-lg font-bold text-foreground"
							lang="ja"
						>
							{#if currentStarQuestion.prefixText}
								<span>{currentStarQuestion.prefixText}</span>
							{/if}
							{#each starPlacedChips as placed, slotIdx (slotIdx)}
								{@const isStar = slotIdx === currentStarQuestion.starPosition}
								<button
									type="button"
									onclick={() => handleClearStarSlot(slotIdx)}
									data-star-slot={slotIdx}
									data-is-star={isStar ? 'true' : 'false'}
									class={cn(
										'inline-flex min-h-10 min-w-16 items-center justify-center rounded-lg border-2 px-3 py-1 text-sm font-bold transition',
										isStar
											? 'border-amber-500 bg-amber-50 text-amber-900 dark:bg-amber-950/50 dark:text-amber-200'
											: 'border-dashed border-primary/40 bg-background text-foreground'
									)}
								>
									{#if placed}
										{placed.text}
									{:else if isStar}
										★
									{:else}
										___
									{/if}
								</button>
							{/each}
							{#if currentStarQuestion.suffixText}
								<span>{currentStarQuestion.suffixText}</span>
							{/if}
						</div>
					</div>

					<div class="flex flex-wrap gap-2" data-star-chip-pool>
						{#each currentStarQuestion.chips as chip, idx (chip.id)}
							{@const used = starSlotChipIds.includes(chip.id)}
							<button
								type="button"
								disabled={used || starChecked === 'correct'}
								onclick={() => handlePickStarChip(chip.id)}
								class={cn(
									'inline-flex items-center gap-1.5 rounded-lg border px-3 py-2 text-sm font-medium transition',
									used
										? 'border-dashed border-border bg-muted/40 text-muted-foreground/40'
										: 'border-border bg-card text-foreground hover:border-primary/50 hover:bg-primary/5'
								)}
								lang="ja"
							>
								<span class="font-mono text-xs text-muted-foreground">{idx + 1}.</span>
								<span>{chip.text}</span>
							</button>
						{/each}
					</div>

					{#if starChecked === 'correct'}
						<div
							class="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-emerald-200 bg-emerald-50/80 p-3.5 text-sm text-emerald-900 dark:border-emerald-900 dark:bg-emerald-950/40 dark:text-emerald-200"
							role="status"
							data-star-feedback="correct"
						>
							<div class="flex items-center gap-2 font-semibold">
								<CheckCircle2 class="size-4 shrink-0" />
								<span>
									Tepat! Posisi ★ berisi “{currentStarQuestion.expectedWindow[
										currentStarQuestion.starPosition
									]}”.
								</span>
							</div>
							{#if starIndex + 1 < starQuestions.length}
								<Button type="button" size="sm" onclick={handleNextStar} class="gap-1.5">
									Soal Berikutnya
									<ArrowRight class="size-3.5" />
								</Button>
							{:else if starCompleted}
								<Badge class="gap-1 bg-emerald-600 text-white">
									<Sparkles class="size-3" />
									Semua soal ★ selesai!
								</Badge>
							{/if}
						</div>
					{:else if starChecked === 'incorrect'}
						<div
							class="flex items-center gap-2 rounded-xl border border-rose-200 bg-rose-50/80 p-3.5 text-sm text-rose-900 dark:border-rose-900 dark:bg-rose-950/40 dark:text-rose-200"
							role="status"
							data-star-feedback="incorrect"
						>
							<XCircle class="size-4 shrink-0" />
							<span>Susunan 4 potongan belum tepat. Klik kotak di atas untuk mengubah isinya.</span>
						</div>
					{/if}

					<div class="flex flex-wrap items-center justify-end gap-2">
						<Button
							type="button"
							variant="outline"
							disabled={starSlotChipIds.every((id) => id === null) || starChecked === 'correct'}
							onclick={() => {
								starSlotChipIds = [null, null, null, null];
								starChecked = 'idle';
							}}
						>
							Bersihkan
						</Button>
						<Button
							type="button"
							disabled={starSlotChipIds.some((id) => id === null) || starChecked === 'correct'}
							onclick={handleCheckStar}
						>
							Periksa Jawaban
						</Button>
					</div>
				</div>
			{:else}
				<p class="py-6 text-center text-sm text-muted-foreground">
					Belum ada contoh kalimat dengan cukup potongan kata untuk mode ini.
				</p>
			{/if}
		</Card.Content>
	</Card.Root>
{/if}
