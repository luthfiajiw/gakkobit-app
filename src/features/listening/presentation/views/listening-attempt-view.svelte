<script lang="ts">
	import { resolve } from '$app/paths';
	import {
		answerListeningPracticeItemUseCase,
		getListeningAttemptDetailUseCase,
		getListeningSetOverviewUseCase,
		listListeningSetsUseCase,
		startListeningAttemptUseCase,
		submitListeningAttemptUseCase
	} from '$dependencies/listening.dependency';
	import { showXpToast } from '$features/activity/presentation/models/activity-xp-toast.model';
	import { Badge } from '$lib/components/ui/badge/index.js';
	import { Button } from '$lib/components/ui/button/index.js';
	import * as Card from '$lib/components/ui/card/index.js';
	import {
		getListeningItemTypeMeta,
		ListeningApiError,
		type ListeningAttemptMode,
		type ListeningAttemptStartData,
		type ListeningPracticeAnswerData,
		type ListeningSubmitAttemptData,
		type StudentListeningSetOverview
	} from '../../domain/entities/listening.entity';
	import type { ListeningRepository } from '../../domain/repositories/listening.repository';
	import ListeningAudioPlayer from '../components/listening-audio-player.svelte';
	import ListeningScriptTranscript from '../components/listening-script-transcript.svelte';
	import {
		buildSubmitAnswers,
		countAnsweredItems,
		formatListeningScore,
		optionLetterLabel,
		shouldShowPromptAfter,
		shouldShowPromptBefore
	} from '../models/listening-player.model';
	import {
		CircleExclamationPoint as AlertCircle,
		ArrowLeft,
		CircleCheck as CheckCircle2,
		ChevronLeft,
		ChevronRight,
		GraduationCap,
		Headphones,
		ListChecks,
		LoaderCircle as Loader2,
		Lock,
		RotateCcw,
		Send,
		Sparkles,
		Trophy,
		CircleX as XCircle
	} from '@lucide/svelte';

	interface Props {
		overview: StudentListeningSetOverview;
		repository?: ListeningRepository;
	}

	const defaultListeningRepository: ListeningRepository = {
		listSets: (query) => listListeningSetsUseCase.exec(query),
		getSetOverview: (id) => getListeningSetOverviewUseCase.exec(id),
		startAttempt: (setId, payload) => startListeningAttemptUseCase.exec(setId, payload),
		answerPracticeItem: (attemptId, payload) =>
			answerListeningPracticeItemUseCase.exec(attemptId, payload),
		submitAttempt: (attemptId, payload) => submitListeningAttemptUseCase.exec(attemptId, payload),
		getAttemptDetail: (attemptId) => getListeningAttemptDetailUseCase.exec(attemptId)
	};

	let { overview, repository = defaultListeningRepository }: Props = $props();

	let stage = $state<'overview' | 'active' | 'review'>('overview');
	let startingMode = $state<ListeningAttemptMode | null>(null);
	let attempt = $state<ListeningAttemptStartData | null>(null);
	let currentIndex = $state(0);
	let selections = $state<Record<string, number>>({});
	let revealed = $state<Record<string, ListeningPracticeAnswerData>>({});
	let playedCounts = $state<Record<string, number>>({});
	let checkingItemId = $state<string | null>(null);
	let submitting = $state(false);
	let submitResult = $state<ListeningSubmitAttemptData | null>(null);
	let errorMessage = $state('');

	const setTypeMeta = $derived(getListeningItemTypeMeta(overview.item_type));
	const currentItem = $derived(attempt?.items[currentIndex] ?? null);
	const currentItemTypeMeta = $derived(
		currentItem ? getListeningItemTypeMeta(currentItem.item_type) : setTypeMeta
	);
	const currentSelection = $derived(currentItem ? selections[currentItem.id] : undefined);
	const currentReveal = $derived(currentItem ? revealed[currentItem.id] : undefined);
	const answeredCount = $derived(attempt ? countAnsweredItems(attempt.items, selections) : 0);
	const totalItems = $derived(attempt?.items.length ?? overview.item_count);

	async function startAttempt(mode: ListeningAttemptMode) {
		if (startingMode) return;
		startingMode = mode;
		errorMessage = '';
		try {
			const started = await repository.startAttempt(overview.id, { mode });
			attempt = started;
			currentIndex = 0;
			selections = {};
			revealed = {};
			playedCounts = {};
			submitResult = null;
			for (const item of started.items) {
				if (typeof item.selected_index === 'number') {
					selections[item.id] = item.selected_index;
				}
			}
			stage = 'active';
		} catch (cause) {
			errorMessage =
				cause instanceof ListeningApiError
					? cause.message
					: 'Gagal memulai sesi choukai. Silakan coba lagi.';
		} finally {
			startingMode = null;
		}
	}

	function selectOption(itemId: string, optionIndex: number) {
		if (revealed[itemId]) return;
		selections = { ...selections, [itemId]: optionIndex };
		errorMessage = '';
	}

	function markAudioPlayed(key: string) {
		playedCounts = { ...playedCounts, [key]: (playedCounts[key] ?? 0) + 1 };
	}

	async function checkCurrentAnswer() {
		if (!attempt || !currentItem || attempt.mode !== 'practice') return;
		const selected = selections[currentItem.id];
		if (selected === undefined || checkingItemId) return;

		checkingItemId = currentItem.id;
		errorMessage = '';
		try {
			const feedback = await repository.answerPracticeItem(attempt.attempt_id, {
				item_id: currentItem.id,
				selected_index: selected
			});
			revealed = { ...revealed, [currentItem.id]: feedback };
		} catch (cause) {
			errorMessage =
				cause instanceof ListeningApiError
					? cause.message
					: 'Gagal memeriksa jawaban. Silakan coba lagi.';
		} finally {
			checkingItemId = null;
		}
	}

	async function handleSubmitAttempt() {
		if (!attempt || submitting) return;
		submitting = true;
		errorMessage = '';
		try {
			const answers = buildSubmitAnswers(attempt.items, selections);
			const result = await repository.submitAttempt(attempt.attempt_id, { answers });
			submitResult = result;
			stage = 'review';
			showXpToast(result, 'Choukai selesai');
		} catch (cause) {
			errorMessage =
				cause instanceof ListeningApiError
					? cause.message
					: 'Gagal mengumpulkan jawaban choukai. Silakan coba lagi.';
		} finally {
			submitting = false;
		}
	}

	function resetToOverview() {
		stage = 'overview';
		attempt = null;
		submitResult = null;
		currentIndex = 0;
		selections = {};
		revealed = {};
		playedCounts = {};
		errorMessage = '';
	}
</script>

<div class="mx-auto flex max-w-4xl flex-col gap-6 px-4 py-6 sm:px-6 sm:py-8 lg:px-8">
	<div class="flex flex-wrap items-center justify-between gap-2">
		<Button
			href={resolve('/(protected)/choukai')}
			variant="ghost"
			size="sm"
			class="gap-1.5 px-2 text-muted-foreground hover:text-foreground"
		>
			<ArrowLeft class="size-4" aria-hidden="true" />
			<span>Kembali ke Daftar Choukai</span>
		</Button>
		<div class="flex items-center gap-2">
			<Badge variant="outline" class="font-semibold">{overview.level}</Badge>
			<Badge
				variant="secondary"
				class="border-border bg-secondary text-secondary-foreground"
			>
				{setTypeMeta.japaneseLabel} · {setTypeMeta.indonesianLabel}
			</Badge>
		</div>
	</div>

	{#if errorMessage}
		<div
			class="flex items-start gap-2.5 rounded-xl border border-destructive/40 bg-destructive/5 p-3.5 text-sm text-destructive"
			role="alert"
		>
			<AlertCircle class="mt-0.5 size-4 shrink-0" aria-hidden="true" />
			<span>{errorMessage}</span>
		</div>
	{/if}

	{#if stage === 'overview'}
		<section class="space-y-5" data-choukai-stage="overview">
			<div class="space-y-2">
				<h1 class="text-2xl font-bold tracking-tight text-foreground sm:text-3xl">
					{overview.title}
				</h1>
				{#if overview.description}
					<p class="text-sm text-muted-foreground sm:text-base">{overview.description}</p>
				{/if}
				<p class="text-xs text-muted-foreground">{setTypeMeta.description}</p>
			</div>

			<div class="grid gap-3 sm:grid-cols-3">
				<Card.Root>
					<Card.Content class="flex items-center gap-3 p-4">
						<span
							class="inline-flex size-10 items-center justify-center rounded-xl bg-secondary text-secondary-foreground"
						>
							<ListChecks class="size-5" aria-hidden="true" />
						</span>
						<div>
							<p class="text-xs text-muted-foreground">Jumlah Soal</p>
							<p class="text-lg font-bold text-foreground tabular-nums">
								{overview.item_count} soal
							</p>
						</div>
					</Card.Content>
				</Card.Root>

				<Card.Root>
					<Card.Content class="flex items-center gap-3 p-4">
						<span
							class="inline-flex size-10 items-center justify-center rounded-xl bg-amber-100 text-amber-700 dark:bg-amber-950/60 dark:text-amber-300"
						>
							<Trophy class="size-5" aria-hidden="true" />
						</span>
						<div>
							<p class="text-xs text-muted-foreground">Skor Terbaik</p>
							<p class="text-lg font-bold text-foreground tabular-nums">
								{formatListeningScore(overview.best_score)}
							</p>
						</div>
					</Card.Content>
				</Card.Root>

				<Card.Root>
					<Card.Content class="flex items-center gap-3 p-4">
						<span
							class="inline-flex size-10 items-center justify-center rounded-xl bg-emerald-100 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300"
						>
							<CheckCircle2 class="size-5" aria-hidden="true" />
						</span>
						<div>
							<p class="text-xs text-muted-foreground">Riwayat</p>
							<p class="text-lg font-bold text-foreground tabular-nums">
								{overview.attempts_count}x dikerjakan
							</p>
						</div>
					</Card.Content>
				</Card.Root>
			</div>

			<div class="grid gap-4 md:grid-cols-2">
				<Card.Root class="flex flex-col justify-between border-2 border-primary/20">
					<Card.Header class="space-y-2">
						<div class="flex items-center gap-2">
							<span
								class="inline-flex size-9 items-center justify-center rounded-xl bg-primary/10 text-primary-ink"
							>
								<GraduationCap class="size-5" aria-hidden="true" />
							</span>
							<div>
								<Card.Title class="text-lg">Mode Latihan</Card.Title>
								<Card.Description>Cocok untuk belajar &amp; memahami dialog</Card.Description>
							</div>
						</div>
					</Card.Header>
					<Card.Content class="space-y-4">
						<ul class="space-y-1.5 text-sm text-muted-foreground">
							<li>• Audio bisa diulang bebas dan diatur kecepatannya (0.75x / 1x).</li>
							<li>• Periksa jawaban per soal untuk langsung melihat naskah dialog &amp; pembahasan.</li>
							<li>• Tetap tercatat skor &amp; XP saat sesi diselesaikan.</li>
						</ul>
						<Button
							type="button"
							class="w-full gap-2"
							disabled={Boolean(startingMode) || overview.item_count === 0}
							data-start-mode="practice"
							onclick={() => void startAttempt('practice')}
						>
							{#if startingMode === 'practice'}
								<Loader2 class="size-4 animate-spin" aria-hidden="true" />
								<span>Memulai Mode Latihan...</span>
							{:else}
								<Headphones class="size-4" aria-hidden="true" />
								<span>Mulai Mode Latihan</span>
							{/if}
						</Button>
					</Card.Content>
				</Card.Root>

				<Card.Root class="flex flex-col justify-between border-2 border-amber-500/30">
					<Card.Header class="space-y-2">
						<div class="flex items-center gap-2">
							<span
								class="inline-flex size-9 items-center justify-center rounded-xl bg-amber-100 text-amber-800 dark:bg-amber-950/60 dark:text-amber-300"
							>
								<Lock class="size-5" aria-hidden="true" />
							</span>
							<div>
								<Card.Title class="text-lg">Mode Simulasi JLPT</Card.Title>
								<Card.Description>Uji kemampuan seperti ujian JLPT asli</Card.Description>
							</div>
						</div>
					</Card.Header>
					<Card.Content class="space-y-4">
						<ul class="space-y-1.5 text-sm text-muted-foreground">
							<li>• Setiap audio hanya diputar <strong>1 kali</strong> tanpa ulang, jeda, atau geser waktu.</li>
							<li>• Naskah &amp; kunci jawaban baru dibuka setelah seluruh soal dikumpulkan.</li>
							<li>• Melatih fokus penuh dan ketepatan menjawab dalam sekali dengar.</li>
						</ul>
						<Button
							type="button"
							variant="outline"
							class="w-full gap-2 border-amber-400 text-amber-900 hover:bg-amber-50 dark:border-amber-700 dark:text-amber-200 dark:hover:bg-amber-950/40"
							disabled={Boolean(startingMode) || overview.item_count === 0}
							data-start-mode="simulation"
							onclick={() => void startAttempt('simulation')}
						>
							{#if startingMode === 'simulation'}
								<Loader2 class="size-4 animate-spin" aria-hidden="true" />
								<span>Memulai Mode Simulasi...</span>
							{:else}
								<Lock class="size-4" aria-hidden="true" />
								<span>Mulai Mode Simulasi</span>
							{/if}
						</Button>
					</Card.Content>
				</Card.Root>
			</div>
		</section>
	{:else if stage === 'active' && attempt && currentItem}
		<section class="space-y-5" data-choukai-stage="active" data-choukai-mode={attempt.mode}>
			<div class="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-border bg-card p-4">
				<div class="space-y-1">
					<div class="flex flex-wrap items-center gap-2">
						<h1 class="text-lg font-bold text-foreground sm:text-xl">{attempt.title}</h1>
						<Badge variant={attempt.mode === 'simulation' ? 'outline' : 'default'}>
							{attempt.mode === 'simulation' ? 'Mode Simulasi (1x)' : 'Mode Latihan'}
						</Badge>
					</div>
					<p class="text-xs text-muted-foreground tabular-nums">
						Soal {currentIndex + 1} dari {totalItems} · Terjawab {answeredCount}/{totalItems}
					</p>
				</div>

				<div class="flex items-center gap-2">
					<Button type="button" variant="ghost" size="sm" onclick={resetToOverview}>
						Keluar Sesi
					</Button>
					<Button
						type="button"
						size="sm"
						class="gap-1.5"
						disabled={submitting}
						data-submit-attempt-button
						onclick={() => void handleSubmitAttempt()}
					>
						{#if submitting}
							<Loader2 class="size-4 animate-spin" aria-hidden="true" />
							<span>Mengirim...</span>
						{:else}
							<Send class="size-4" aria-hidden="true" />
							<span>Selesaikan ({answeredCount}/{totalItems})</span>
						{/if}
					</Button>
				</div>
			</div>

			{#if totalItems > 1}
				<div class="flex flex-wrap gap-1.5" role="navigation" aria-label="Navigasi nomor soal">
					{#each attempt.items as navItem, idx (navItem.id)}
						{@const isSelected = idx === currentIndex}
						{@const isAnswered = selections[navItem.id] !== undefined}
						{@const feedback = revealed[navItem.id]}
						<Button
							type="button"
							size="sm"
							variant={isSelected ? 'default' : isAnswered ? 'secondary' : 'outline'}
							class="h-8 min-w-9 px-2 text-xs tabular-nums"
							aria-current={isSelected ? 'step' : undefined}
							onclick={() => (currentIndex = idx)}
						>
							{idx + 1}
							{#if feedback}
								<span class="ml-1" aria-hidden="true">{feedback.is_correct ? '✓' : '✗'}</span>
							{/if}
						</Button>
					{/each}
				</div>
			{/if}

			<Card.Root class="overflow-hidden">
				<Card.Header class="space-y-2 border-b border-border/60 bg-muted/20">
					<div class="flex flex-wrap items-center justify-between gap-2">
						<span class="text-xs font-semibold tracking-wide text-muted-foreground uppercase">
							Soal {currentIndex + 1}
						</span>
						<Badge variant="outline" class="text-xs">
							{currentItemTypeMeta.japaneseLabel} · {currentItemTypeMeta.indonesianLabel}
						</Badge>
					</div>
					{#if shouldShowPromptBefore(currentItem.question_position)}
						<Card.Title class="text-base leading-relaxed font-semibold text-foreground sm:text-lg" lang="ja">
							{currentItem.prompt_text}
						</Card.Title>
					{/if}
				</Card.Header>

				<Card.Content class="space-y-5 p-4 sm:p-6">
					{#if currentItem.situation_image_url}
						<figure class="overflow-hidden rounded-xl border border-border bg-muted/20 p-2">
							<img
								src={currentItem.situation_image_url}
								alt={`Ilustrasi situasi soal ${currentIndex + 1}`}
								class="mx-auto max-h-72 w-auto rounded-lg object-contain"
							/>
						</figure>
					{/if}

					{#key currentItem.id}
						<ListeningAudioPlayer
							src={currentItem.audio_url}
							mode={attempt.mode}
							label={`Audio Soal ${currentIndex + 1}`}
							playCount={playedCounts[currentItem.id] ?? 0}
							onPlayedOnce={() => markAudioPlayed(currentItem.id)}
						/>
					{/key}

					{#if shouldShowPromptAfter(currentItem.question_position)}
						<div class="rounded-xl border border-border/70 bg-muted/20 p-3.5">
							<p class="mb-1 text-xs font-semibold text-muted-foreground uppercase">Pertanyaan</p>
							<p class="text-base leading-relaxed font-semibold text-foreground" lang="ja">
								{currentItem.prompt_text}
							</p>
						</div>
					{/if}

					<div class="space-y-2.5" role="radiogroup" aria-label={`Pilihan jawaban soal ${currentIndex + 1}`}>
						<div
							class={currentItem.options.some((opt) => Boolean(opt.image_url))
								? 'grid gap-3 sm:grid-cols-2'
								: 'flex flex-col gap-2.5'}
						>
							{#each currentItem.options as opt (opt.index)}
								{@const isChosen = currentSelection === opt.index}
								{@const isCorrectOption = currentReveal && currentReveal.correct_index === opt.index}
								{@const isWrongChosen =
									currentReveal && isChosen && currentReveal.correct_index !== opt.index}
								{@const optAudioKey = `opt:${currentItem.id}:${opt.index}`}
								<div
									role="radio"
									tabindex={currentReveal ? -1 : 0}
									aria-checked={isChosen}
									data-listening-option={opt.index}
									onclick={() => selectOption(currentItem.id, opt.index)}
									onkeydown={(event) => {
										if (event.key === 'Enter' || event.key === ' ') {
											event.preventDefault();
											selectOption(currentItem.id, opt.index);
										}
									}}
									class={`flex cursor-pointer flex-col gap-2.5 rounded-xl border-2 p-3.5 transition-all outline-none focus-visible:ring-2 focus-visible:ring-ring ${
										isCorrectOption
											? 'border-emerald-500 bg-emerald-50/70 dark:bg-emerald-950/30'
											: isWrongChosen
												? 'border-destructive bg-destructive/10'
												: isChosen
													? 'border-primary bg-primary/5'
													: 'border-border bg-card hover:border-primary/40'
									} ${currentReveal ? 'cursor-default' : ''}`}
								>
									<div class="flex items-start gap-3">
										<span
											class={`mt-0.5 inline-flex size-7 shrink-0 items-center justify-center rounded-full text-xs font-bold ${
												isCorrectOption
													? 'bg-emerald-600 text-white'
													: isWrongChosen
														? 'bg-destructive text-destructive-foreground'
														: isChosen
															? 'bg-primary text-primary-foreground'
															: 'bg-muted text-muted-foreground'
											}`}
										>
											{optionLetterLabel(opt.index)}
										</span>
										<div class="min-w-0 flex-1 space-y-2">
											{#if opt.label}
												<p class="text-sm leading-relaxed font-medium text-foreground sm:text-base" lang="ja">
													{opt.label}
												</p>
											{/if}
											{#if opt.image_url}
												<img
													src={opt.image_url}
													alt={`Pilihan ${optionLetterLabel(opt.index)}`}
													class="max-h-40 w-auto rounded-lg border border-border object-contain"
												/>
											{/if}
											{#if opt.audio_url}
												{#key optAudioKey}
													<ListeningAudioPlayer
														src={opt.audio_url}
														mode={attempt.mode}
														compact
														label={`Putar Pilihan ${optionLetterLabel(opt.index)}`}
														playCount={playedCounts[optAudioKey] ?? 0}
														onPlayedOnce={() => markAudioPlayed(optAudioKey)}
													/>
												{/key}
											{/if}
										</div>
									</div>
								</div>
							{/each}
						</div>
					</div>

					{#if attempt.mode === 'practice'}
						<div class="flex flex-wrap items-center justify-between gap-3 border-t border-border pt-4">
							{#if !currentReveal}
								<p class="text-xs text-muted-foreground">
									Pilih jawaban lalu klik <strong>Periksa Jawaban</strong> untuk membuka naskah dialog &amp;
									pembahasan.
								</p>
								<Button
									type="button"
									disabled={currentSelection === undefined || checkingItemId === currentItem.id}
									data-check-practice-answer
									onclick={() => void checkCurrentAnswer()}
								>
									{#if checkingItemId === currentItem.id}
										<Loader2 class="mr-1.5 size-4 animate-spin" aria-hidden="true" />
										<span>Memeriksa...</span>
									{:else}
										<span>Periksa Jawaban</span>
									{/if}
								</Button>
							{:else}
								<div class="flex items-center gap-2 text-sm font-semibold">
									{#if currentReveal.is_correct}
										<CheckCircle2 class="size-5 text-emerald-600" aria-hidden="true" />
										<span class="text-emerald-700 dark:text-emerald-400">
											Benar! Jawaban tepat adalah pilihan {optionLetterLabel(currentReveal.correct_index)}.
										</span>
									{:else}
										<XCircle class="size-5 text-destructive" aria-hidden="true" />
										<span class="text-destructive">
											Belum tepat. Jawaban yang benar adalah pilihan {optionLetterLabel(currentReveal.correct_index)}.
										</span>
									{/if}
								</div>
							{/if}
						</div>

						{#if currentReveal}
							<ListeningScriptTranscript
								script={currentReveal.script}
								explanationHtml={currentReveal.explanation_html}
								itemId={currentItem.id}
								level={attempt.level}
								audioUrl={currentItem.audio_url ?? ''}
							/>
						{/if}
					{/if}
				</Card.Content>

				<Card.Footer class="flex items-center justify-between gap-2 border-t border-border bg-muted/15 px-4 py-3 sm:px-6">
					<Button
						type="button"
						variant="outline"
						size="sm"
						disabled={currentIndex <= 0}
						onclick={() => (currentIndex = Math.max(0, currentIndex - 1))}
					>
						<ChevronLeft class="mr-1 size-4" aria-hidden="true" />
						Soal Sebelumnya
					</Button>

					{#if currentIndex < totalItems - 1}
						<Button
							type="button"
							size="sm"
							onclick={() => (currentIndex = Math.min(totalItems - 1, currentIndex + 1))}
						>
							Soal Berikutnya
							<ChevronRight class="ml-1 size-4" aria-hidden="true" />
						</Button>
					{:else}
						<Button
							type="button"
							size="sm"
							class="gap-1.5"
							disabled={submitting}
							onclick={() => void handleSubmitAttempt()}
						>
							{#if submitting}
								<Loader2 class="size-4 animate-spin" aria-hidden="true" />
								<span>Mengirim...</span>
							{:else}
								<Send class="size-4" aria-hidden="true" />
								<span>Kumpulkan Jawaban</span>
							{/if}
						</Button>
					{/if}
				</Card.Footer>
			</Card.Root>
		</section>
	{:else if stage === 'review' && submitResult}
		<section class="space-y-6" data-choukai-stage="review">
			<Card.Root class="border-2 border-primary/20 bg-card">
				<Card.Content class="flex flex-col gap-4 p-6 sm:flex-row sm:items-center sm:justify-between">
					<div class="space-y-2">
						<div class="flex flex-wrap items-center gap-2">
							<Badge variant="secondary">
								{submitResult.mode === 'simulation' ? 'Mode Simulasi' : 'Mode Latihan'}
							</Badge>
							{#if submitResult.xp_awarded > 0}
								<Badge
									variant="outline"
									class="gap-1 border-amber-300 bg-amber-50 text-amber-800 dark:border-amber-800 dark:bg-amber-950/50 dark:text-amber-300"
								>
									<Sparkles class="size-3" aria-hidden="true" />
									+{submitResult.xp_awarded} XP
								</Badge>
							{/if}
						</div>
						<h1 class="text-2xl font-bold text-foreground sm:text-3xl">
							Skor Anda: {formatListeningScore(submitResult.score_percent)}
						</h1>
						<p class="text-sm text-muted-foreground tabular-nums">
							Benar {submitResult.correct_count} dari {submitResult.total_items} soal pada set
							<strong>{overview.title}</strong>.
						</p>
					</div>

					<div class="flex flex-wrap gap-2">
						<Button type="button" variant="outline" class="gap-1.5" onclick={resetToOverview}>
							<RotateCcw class="size-4" aria-hidden="true" />
							<span>Ulangi Set</span>
						</Button>
						<Button href={resolve('/(protected)/choukai')}>Daftar Choukai</Button>
					</div>
				</Card.Content>
			</Card.Root>

			<div class="space-y-4">
				<h2 class="text-lg font-bold text-foreground">Pembahasan Lengkap &amp; Naskah Dialog</h2>
				{#each submitResult.items as reviewItem, idx (reviewItem.id)}
					{@const itemMeta = getListeningItemTypeMeta(reviewItem.item_type)}
					<Card.Root>
						<Card.Header class="space-y-2 border-b border-border/60 bg-muted/20">
							<div class="flex flex-wrap items-center justify-between gap-2">
								<div class="flex items-center gap-2">
									<span class="text-xs font-semibold text-muted-foreground uppercase">
										Soal {idx + 1}
									</span>
									<Badge variant="outline" class="text-xs">{itemMeta.japaneseLabel}</Badge>
								</div>
								{#if reviewItem.is_correct}
									<Badge class="gap-1 bg-emerald-600 text-white hover:bg-emerald-600">
										<CheckCircle2 class="size-3" aria-hidden="true" />
										Benar
									</Badge>
								{:else}
									<Badge variant="destructive" class="gap-1">
										<XCircle class="size-3" aria-hidden="true" />
										{reviewItem.selected_index === null ? 'Tidak dijawab' : 'Kurang tepat'}
									</Badge>
								{/if}
							</div>
							<Card.Title class="text-base leading-relaxed font-semibold text-foreground" lang="ja">
								{reviewItem.prompt_text}
							</Card.Title>
						</Card.Header>

						<Card.Content class="space-y-4 p-4 sm:p-5">
							{#if reviewItem.situation_image_url}
								<img
									src={reviewItem.situation_image_url}
									alt={`Ilustrasi situasi soal ${idx + 1}`}
									class="mx-auto max-h-60 w-auto rounded-lg border border-border object-contain"
								/>
							{/if}

							<ListeningAudioPlayer
								src={reviewItem.audio_url}
								mode={submitResult.mode}
								isReview
								label={`Putar Ulang Audio Soal ${idx + 1}`}
							/>

							<div class="grid gap-2 sm:grid-cols-2">
								{#each reviewItem.options as opt (opt.index)}
									{@const isCorrectOpt = opt.index === reviewItem.correct_index}
									{@const isPickedOpt = opt.index === reviewItem.selected_index}
									<div
										class={`flex flex-col gap-2 rounded-xl border p-3 text-sm ${
											isCorrectOpt
												? 'border-emerald-500 bg-emerald-50/70 dark:bg-emerald-950/30'
												: isPickedOpt
													? 'border-destructive bg-destructive/10'
													: 'border-border bg-card'
										}`}
									>
										<div class="flex items-start gap-2.5">
											<span
												class={`inline-flex size-6 shrink-0 items-center justify-center rounded-full text-xs font-bold ${
													isCorrectOpt
														? 'bg-emerald-600 text-white'
														: isPickedOpt
															? 'bg-destructive text-destructive-foreground'
															: 'bg-muted text-muted-foreground'
												}`}
											>
												{optionLetterLabel(opt.index)}
											</span>
											<div class="min-w-0 flex-1 space-y-1.5">
												{#if opt.label}
													<p class="font-medium text-foreground" lang="ja">{opt.label}</p>
												{/if}
												{#if opt.image_url}
													<img
														src={opt.image_url}
														alt={`Pilihan ${optionLetterLabel(opt.index)}`}
														class="max-h-32 w-auto rounded border border-border object-contain"
													/>
												{/if}
												{#if opt.audio_url}
													<ListeningAudioPlayer
														src={opt.audio_url}
														mode={submitResult.mode}
														isReview
														compact
														label={`Pilihan ${optionLetterLabel(opt.index)}`}
													/>
												{/if}
												{#if isCorrectOpt}
													<p class="text-xs font-semibold text-emerald-700 dark:text-emerald-400">
														Jawaban benar
													</p>
												{:else if isPickedOpt}
													<p class="text-xs font-semibold text-destructive">Pilihan Anda</p>
												{/if}
											</div>
										</div>
									</div>
								{/each}
							</div>

							<ListeningScriptTranscript
								script={reviewItem.script}
								explanationHtml={reviewItem.explanation_html}
								itemId={reviewItem.id}
								level={overview.level}
								audioUrl={reviewItem.audio_url ?? ''}
							/>
						</Card.Content>
					</Card.Root>
				{/each}
			</div>
		</section>
	{/if}
</div>
