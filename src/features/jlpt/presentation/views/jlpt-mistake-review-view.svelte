<script lang="ts">
	import { resolve } from '$app/paths';
	import DOMPurify from 'isomorphic-dompurify';
	import { toast } from 'svelte-sonner';
	import { Badge } from '$lib/components/ui/badge/index.js';
	import { Button } from '$lib/components/ui/button/index.js';
	import * as Card from '$lib/components/ui/card/index.js';
	import { showXpToast } from '$features/activity/presentation/models/activity-xp-toast.model';
	import {
	submitJlptMistakeReviewAnswerUseCase
} from '$dependencies/jlpt.dependency';
	import { getMondaiMeta, isJlptMondaiType } from '../../domain/entities/jlpt.entity';
	import {
		MISTAKE_SOURCE_LABELS,
		type MistakeReviewItem,
		type MistakeReviewSession,
		type MistakeReviewSubmitResult
	} from '../../domain/entities/jlpt-mistake.entity';
	import { formatMasteryProgress } from '../models/jlpt-mistake.model';
	import JlptNarabekaeDisplay from '../components/jlpt-narabekae-display.svelte';
	import {
		ArrowLeft,
		ArrowRight,
		Award,
		CircleCheck as CheckCircle2,
		RotateCcw,
		Sparkles,
		Star,
		Volume2,
		CircleX as XCircle
	} from '@lucide/svelte';

	interface Props {
		session: MistakeReviewSession;
	}

	let { session }: Props = $props();

	let currentIndex = $state(0);
	let selectedOptionIndex = $state<number | null>(null);
	let starSlotTokens = $state<(string | null)[]>([null, null, null, null]);
	let submitting = $state(false);
	let currentResult = $state<MistakeReviewSubmitResult | null>(null);
	let finished = $state(false);
	let sessionCorrectCount = $state(0);
	let sessionGraduatedCount = $state(0);
	let sessionTotalXp = $state(0);

	const items = $derived(session.items);
	const currentItem = $derived<MistakeReviewItem | null>(items[currentIndex] ?? null);
	const isGrammarStar = $derived(
		currentItem?.source_type === 'grammar_star' && Boolean(currentItem.grammar_star)
	);

	// Track used pool indices for grammar_star so duplicate token strings work cleanly
	let usedPoolIndices = $state<(number | null)[]>([null, null, null, null]);

	function resetItemState() {
		selectedOptionIndex = null;
		starSlotTokens = [null, null, null, null];
		usedPoolIndices = [null, null, null, null];
		currentResult = null;
	}

	function pickPoolToken(poolIndex: number, text: string) {
		if (currentResult) return;
		if (usedPoolIndices.includes(poolIndex)) return;
		const emptySlot = starSlotTokens.findIndex((t) => t === null);
		if (emptySlot === -1) return;
		const nextTokens = [...starSlotTokens];
		const nextPool = [...usedPoolIndices];
		nextTokens[emptySlot] = text;
		nextPool[emptySlot] = poolIndex;
		starSlotTokens = nextTokens;
		usedPoolIndices = nextPool;
	}

	function clearStarSlot(slotIndex: number) {
		if (currentResult) return;
		const nextTokens = [...starSlotTokens];
		const nextPool = [...usedPoolIndices];
		nextTokens[slotIndex] = null;
		nextPool[slotIndex] = null;
		starSlotTokens = nextTokens;
		usedPoolIndices = nextPool;
	}

	const canSubmit = $derived.by(() => {
		if (!currentItem || currentResult || submitting) return false;
		if (isGrammarStar) {
			return starSlotTokens.every((t) => t !== null);
		}
		return selectedOptionIndex !== null;
	});

	async function handleSubmit() {
		if (!currentItem || !canSubmit) return;
		submitting = true;
		try {
			const payload = isGrammarStar
				? { placed_tokens: starSlotTokens as string[] }
				: { selected_index: selectedOptionIndex as number };

			const res = await submitJlptMistakeReviewAnswerUseCase.exec(currentItem.mistake_id, {
				...payload,
				session_id: session.session_id
			});
			currentResult = res;

			if (res.is_correct) {
				sessionCorrectCount += 1;
			}
			if (res.graduated) {
				sessionGraduatedCount += 1;
			}
			if (res.xp_awarded > 0) {
				sessionTotalXp += res.xp_awarded;
				showXpToast(
					{
						xp_awarded: res.xp_awarded,
						today_xp: res.today_xp,
						daily_xp_goal: res.daily_xp_goal,
						current_streak: res.current_streak
					},
					'Review Bank Soal Salah'
				);
			}
		} catch (cause) {
			toast.error(cause instanceof Error ? cause.message : 'Gagal memeriksa jawaban review.');
		} finally {
			submitting = false;
		}
	}

	function handleNext() {
		if (currentIndex + 1 < items.length) {
			currentIndex += 1;
			resetItemState();
		} else {
			finished = true;
		}
	}

	function sanitizeHtml(html: string): string {
		return DOMPurify.sanitize(html);
	}
</script>

<div class="mx-auto flex max-w-4xl flex-col gap-6 px-4 py-6 sm:px-6 sm:py-8 lg:px-8">
	<div class="flex items-center justify-between gap-2">
		<Button
			variant="ghost"
			size="sm"
			href={resolve('/jlpt/mistakes')}
			class="-ml-2 gap-1.5 text-muted-foreground"
		>
			<ArrowLeft class="size-4" />
			Kembali ke Bank Soal Salah
		</Button>
		{#if items.length > 0 && !finished}
			<Badge variant="outline" class="tabular-nums">
				Soal {currentIndex + 1} / {items.length}
			</Badge>
		{/if}
	</div>

	{#if items.length === 0}
		<Card.Root class="border-dashed">
			<Card.Content class="space-y-4 p-10 text-center">
				<CheckCircle2 class="mx-auto size-10 text-emerald-600" />
				<div class="space-y-1">
					<h1 class="text-lg font-bold text-foreground">Tidak Ada Soal Salah Aktif</h1>
					<p class="text-sm text-muted-foreground">
						Semua soal pada filter ini sudah dikuasai atau belum ada catatan kesalahan.
					</p>
				</div>
				<Button href={resolve('/jlpt/mistakes')}>Kembali ke Bank Soal Salah</Button>
			</Card.Content>
		</Card.Root>
	{:else if finished}
		<Card.Root class="border-emerald-300 dark:border-emerald-800">
			<Card.Content class="space-y-5 p-8 text-center">
				<Award class="mx-auto size-12 text-emerald-600" />
				<div class="space-y-1">
					<h1 class="text-2xl font-bold text-foreground">Sesi Review Kuis Selesai!</h1>
					<p class="text-sm text-muted-foreground">
						Anda menjawab benar <strong>{sessionCorrectCount}</strong>
						dari
						<strong>{items.length}</strong>
						soal.
					</p>
				</div>
				<div class="mx-auto grid max-w-md grid-cols-3 gap-3">
					<div class="rounded-xl border border-border bg-muted/20 p-3">
						<p class="text-xs text-muted-foreground">Benar</p>
						<p class="text-xl font-bold text-foreground">{sessionCorrectCount}/{items.length}</p>
					</div>
					<div class="rounded-xl border border-border bg-muted/20 p-3">
						<p class="text-xs text-muted-foreground">Dikuasai</p>
						<p class="text-xl font-bold text-emerald-600">{sessionGraduatedCount}</p>
					</div>
					<div class="rounded-xl border border-border bg-muted/20 p-3">
						<p class="text-xs text-muted-foreground">XP Harian</p>
						<p class="text-xl font-bold text-primary-ink">+{sessionTotalXp}</p>
					</div>
				</div>
				<div class="flex flex-wrap justify-center gap-3 pt-2">
					<Button variant="outline" href={resolve('/jlpt/mistakes')}>Lihat Bank Soal Salah</Button>
					<Button href={resolve('/jlpt/analysis')}>Lihat Analisis Kelemahan</Button>
				</div>
			</Card.Content>
		</Card.Root>
	{:else if currentItem}
		{@const mondai = isJlptMondaiType(currentItem.mondai_type)
			? getMondaiMeta(currentItem.mondai_type)
			: null}
		<Card.Root>
			<Card.Header class="space-y-2 border-b border-border/60 bg-muted/20 pb-4">
				<div class="flex flex-wrap items-center justify-between gap-2">
					<div class="flex flex-wrap items-center gap-1.5">
						<Badge variant="outline">{MISTAKE_SOURCE_LABELS[currentItem.source_type]}</Badge>
						{#if currentItem.level}
							<Badge variant="secondary" class="font-bold">{currentItem.level}</Badge>
						{/if}
						{#if mondai}
							<Badge variant="secondary">{mondai.label}</Badge>
						{/if}
					</div>
					<span class="text-xs text-muted-foreground">
						Progres: {formatMasteryProgress(currentItem.consecutive_correct_days, 'active')}
					</span>
				</div>
			</Card.Header>

			<Card.Content class="space-y-5 pt-6">
				{#if currentItem.stimulus_html || currentItem.stimulus_image_url}
					<div class="space-y-3 rounded-xl border border-border bg-muted/20 p-4">
						{#if currentItem.stimulus_title}
							<p class="text-xs font-semibold text-muted-foreground">
								{currentItem.stimulus_title}
							</p>
						{/if}
						{#if currentItem.stimulus_image_url}
							<img
								src={currentItem.stimulus_image_url}
								alt="Stimulus"
								class="max-h-72 rounded-lg object-contain"
							/>
						{/if}
						{#if currentItem.stimulus_html}
							<div class="prose prose-sm dark:prose-invert max-w-none text-foreground">
								<!-- eslint-disable-next-line svelte/no-at-html-tags -->
								{@html sanitizeHtml(currentItem.stimulus_html)}
							</div>
						{/if}
					</div>
				{/if}

				{#if currentItem.audio_url}
					<div class="flex items-center gap-2 rounded-xl border border-border bg-muted/20 p-3">
						<Volume2 class="size-4 shrink-0 text-primary-ink" />
						<audio controls src={currentItem.audio_url} class="h-9 flex-1"></audio>
					</div>
				{/if}

				{#if currentItem.image_url}
					<img
						src={currentItem.image_url}
						alt="Gambar soal"
						class="mx-auto max-h-64 rounded-lg border border-border object-contain"
					/>
				{/if}

				{#if isGrammarStar && currentItem.grammar_star}
					{@const gs = currentItem.grammar_star}
					<div class="space-y-4">
						<div class="space-y-1">
							<Badge variant="outline" class="font-bold">{gs.pattern}</Badge>
							<p class="text-sm text-muted-foreground">{gs.indonesian}</p>
						</div>

						<!-- 4-slot Bunpou ★ layout -->
						<div
							class="rounded-xl border border-amber-200 bg-amber-50/40 p-4 dark:border-amber-900/50 dark:bg-amber-950/20"
						>
							<p
								class="mb-2 flex items-center gap-1.5 text-xs font-semibold text-amber-800 dark:text-amber-300"
							>
								<Star class="size-3.5 fill-amber-500 text-amber-500" />
								Susun keempat potongan kalimat ke dalam 4 slot di bawah ini:
							</p>
							<div class="flex flex-wrap items-center gap-2 text-base font-medium text-foreground">
								{#if gs.prefix}
									<span>{gs.prefix}</span>
								{/if}
								{#each starSlotTokens as slotText, sIdx (sIdx)}
									<button
										type="button"
										disabled={Boolean(currentResult) || slotText === null}
										onclick={() => clearStarSlot(sIdx)}
										class="inline-flex min-w-20 items-center justify-center gap-1 rounded-lg border-2 px-3 py-1 text-sm font-semibold transition {sIdx ===
										gs.star_position
											? 'border-amber-500 bg-amber-100/80 text-amber-950 dark:bg-amber-900/40 dark:text-amber-100'
											: 'border-border bg-background text-foreground'}"
									>
										{#if sIdx === gs.star_position}
											<Star class="size-3 fill-amber-500 text-amber-500" />
										{/if}
										{slotText ?? '___'}
									</button>
								{/each}
								{#if gs.suffix}
									<span>{gs.suffix}</span>
								{/if}
							</div>
						</div>

						<!-- Pool chips -->
						<div class="flex flex-wrap gap-2">
							{#each gs.pool_tokens as tok, pIdx (pIdx)}
								{@const used = usedPoolIndices.includes(pIdx)}
								<Button
									type="button"
									size="sm"
									variant={used ? 'secondary' : 'outline'}
									disabled={used || Boolean(currentResult)}
									onclick={() => pickPoolToken(pIdx, tok)}
								>
									{tok}
								</Button>
							{/each}
						</div>
					</div>
				{:else}
					{#if currentItem.prompt_html}
						<div class="prose prose-base dark:prose-invert max-w-none text-foreground">
							<!-- eslint-disable-next-line svelte/no-at-html-tags -->
							{@html sanitizeHtml(currentItem.prompt_html)}
						</div>
					{:else}
						<p class="text-base font-medium text-foreground">{currentItem.prompt_text}</p>
					{/if}

					{#if currentItem.narabekae_slots}
						<JlptNarabekaeDisplay slots={currentItem.narabekae_slots} />
					{/if}

					<div class="space-y-2.5" role="radiogroup" aria-label="Pilihan jawaban review">
						{#each currentItem.options as opt (opt.index)}
							{@const isSelected = selectedOptionIndex === opt.index}
							{@const isCorrectOpt = currentResult && currentResult.correct_index === opt.index}
							{@const isWrongChoice =
								currentResult && isSelected && currentResult.correct_index !== opt.index}
							<button
								type="button"
								role="radio"
								aria-checked={isSelected}
								disabled={Boolean(currentResult)}
								onclick={() => (selectedOptionIndex = opt.index)}
								class="flex w-full items-start gap-3 rounded-xl border-2 p-3.5 text-left transition-colors {isCorrectOpt
									? 'border-emerald-500 bg-emerald-50/70 dark:border-emerald-800 dark:bg-emerald-950/30'
									: isWrongChoice
										? 'border-rose-500 bg-rose-50/70 dark:border-rose-800 dark:bg-rose-950/30'
										: isSelected
											? 'border-primary bg-primary/5'
											: 'border-border bg-card hover:border-primary/40'}"
							>
								<span
									class="mt-0.5 inline-flex size-6 shrink-0 items-center justify-center rounded-full border text-xs font-bold"
								>
									{opt.index + 1}
								</span>
								<div class="space-y-1.5">
									{#if opt.label}
										<span class="block text-sm font-medium text-foreground">{opt.label}</span>
									{/if}
									{#if opt.image_url}
										<img
											src={opt.image_url}
											alt={`Opsi ${opt.index + 1}`}
											class="max-h-32 rounded border border-border object-contain"
										/>
									{/if}
									{#if opt.audio_url}
										<audio controls src={opt.audio_url} class="h-8 w-64"></audio>
									{/if}
								</div>
							</button>
						{/each}
					</div>
				{/if}

				{#if currentResult}
					<div
						class="space-y-3 rounded-xl border p-4 {currentResult.is_correct
							? 'border-emerald-300 bg-emerald-50/60 dark:border-emerald-800 dark:bg-emerald-950/20'
							: 'border-rose-300 bg-rose-50/60 dark:border-rose-800 dark:bg-rose-950/20'}"
						data-mistake-review-feedback
					>
						<div class="flex flex-wrap items-center justify-between gap-2">
							<div class="flex items-center gap-2 font-bold text-foreground">
								{#if currentResult.is_correct}
									<CheckCircle2 class="size-5 text-emerald-600" />
									<span>Jawaban Benar!</span>
								{:else}
									<XCircle class="size-5 text-destructive" />
									<span>Belum Tepat</span>
								{/if}
							</div>

							{#if currentResult.graduated}
								<Badge class="gap-1 bg-emerald-600 text-white hover:bg-emerald-600">
									<Sparkles class="size-3" />
									Dikuasai! Keluar dari Daftar Aktif
								</Badge>
							{:else if currentResult.same_day_repeat}
								<Badge
									variant="outline"
									class="border-amber-400 text-amber-800 dark:text-amber-300"
								>
									Benar di hari yang sama ({currentResult.consecutive_correct_days}/2) — ulangi di
									hari berbeda untuk lulus
								</Badge>
							{:else if currentResult.is_correct}
								<Badge variant="secondary">
									Progres: {currentResult.consecutive_correct_days}/2 — benar 1× lagi di hari
									berbeda
								</Badge>
							{:else}
								<Badge variant="destructive" class="gap-1">
									<RotateCcw class="size-3" />
									Reset ke 0/2
								</Badge>
							{/if}
						</div>

						{#if currentResult.expected_tokens && currentResult.expected_tokens.length > 0}
							<p class="text-xs text-foreground">
								Urutan benar: <strong>{currentResult.expected_tokens.join(' ')}</strong>
							</p>
						{/if}

						{#if currentResult.audio_script && currentResult.audio_script.length > 0}
							<div class="space-y-1 rounded-lg bg-background/80 p-3 text-xs">
								<p class="font-semibold text-foreground">Transkrip Audio</p>
								{#each currentResult.audio_script as turn, tIdx (tIdx)}
									<p class="text-muted-foreground">
										<strong class="text-foreground">{turn.speaker}:</strong>
										{turn.text}
									</p>
								{/each}
							</div>
						{/if}

						{#if currentResult.explanation_html}
							<div class="prose prose-xs dark:prose-invert max-w-none text-foreground">
								<!-- eslint-disable-next-line svelte/no-at-html-tags -->
								{@html sanitizeHtml(currentResult.explanation_html)}
							</div>
						{/if}
					</div>
				{/if}

				<div class="flex items-center justify-end gap-3 border-t border-border/60 pt-4">
					{#if !currentResult}
						<Button type="button" disabled={!canSubmit} onclick={() => void handleSubmit()}>
							{submitting ? 'Memeriksa...' : 'Periksa Jawaban'}
						</Button>
					{:else}
						<Button type="button" onclick={handleNext} class="gap-1.5">
							{currentIndex + 1 < items.length ? 'Soal Berikutnya' : 'Lihat Ringkasan'}
							<ArrowRight class="size-4" />
						</Button>
					{/if}
				</div>
			</Card.Content>
		</Card.Root>
	{/if}
</div>
