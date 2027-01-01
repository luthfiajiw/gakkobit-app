<script lang="ts">
	import PracticeBackLink from '$features/belajar/presentation/components/practice-back-link.svelte';
	import { showXpToast } from '$features/activity/presentation/models/activity-xp-toast.model';
	import { withPracticeCourse } from '$lib/navigation/practice-library';
	import { onMount, untrack } from 'svelte';
	import {
	getSrsSessionUseCase,
	submitSrsReviewUseCase
} from '$dependencies/srs.dependency';
	import JapaneseSpeechControls from '$lib/components/japanese-speech-controls.svelte';
	import { Button } from '$lib/components/ui/button/index.js';
	import * as Card from '$lib/components/ui/card/index.js';
	import { Progress } from '$lib/components/ui/progress/index.js';
	import { HttpError } from '$lib/http/http-error';
	import { JapaneseSpeechPlayer } from '$lib/japanese-speech';
	import type { SrsRating, SrsSession, SrsSummary } from '../../domain/entities/srs.entity';
	import { tryGetSrsSummaryContext } from '../contexts/srs-summary-context.svelte';
	import { resolveSrsCardSpeechText } from '../models/srs-card-dispatcher.model';
	import {
		applyReviewResult,
		buildSubmitSrsReviewPayload,
		calculateSessionProgress,
		clampDurationMs,
		createReviewSessionState,
		generateReviewIdempotencyKey,
		shouldDecrementDueCount
	} from '../models/srs-review-session.model';
	import SrsFlashcard from '../components/srs-flashcard.svelte';
	import SrsRatingBar from '../components/srs-rating-bar.svelte';
	import SrsSessionSummary from '../components/srs-session-summary.svelte';
	import { CircleExclamationPoint as AlertCircle, BookOpen, CircleCheck as CheckCircle2, House, RefreshCw } from '@lucide/svelte';

	interface Props {
		initialSession: SrsSession;
		initialSummary: SrsSummary | null;
		loadError?: string | null;
	}

	let { initialSession, initialSummary, loadError = null }: Props = $props();

	const srsSummaryContext = tryGetSrsSummaryContext();

	let sessionState = $state(createReviewSessionState(untrack(() => initialSession)));
	let revealed = $state(false);
	let isSubmitting = $state(false);
	let submittingRating = $state<SrsRating | null>(null);
	let submitError = $state<string | null>(null);
	let lastFailedRating = $state<SrsRating | null>(null);
	let loadingNextBatch = $state(false);

	// Per-card attempt state (reset whenever active card advances)
	let cardShownAt = $state(Date.now());
	let pendingIdempotencyKey = $state(generateReviewIdempotencyKey());

	// Audio playback state
	let isPlayingAudio = $state(false);
	let audioError = $state<string | null>(null);
	let speechPlayer: JapaneseSpeechPlayer | undefined;

	const currentCard = $derived(sessionState.queue[0] ?? null);
	const progress = $derived(calculateSessionProgress(sessionState));
	const isSessionFinished = $derived(
		sessionState.initialCount > 0 && sessionState.queue.length === 0
	);
	const isEmptySession = $derived(sessionState.initialCount === 0);
	const hasEnrolledTopics = $derived((initialSummary?.enrolled_topics_count ?? 0) > 0);
	const hasMoreCardsAfterBatch = $derived(
		sessionState.dueRemainingFromServer > 0 || sessionState.newRemainingFromServer > 0
	);

	function stopAudio() {
		speechPlayer?.stop();
		isPlayingAudio = false;
	}

	function handlePlayAudio() {
		if (!currentCard || !speechPlayer) return;
		audioError = null;

		if (isPlayingAudio) {
			stopAudio();
			return;
		}

		const text = resolveSrsCardSpeechText(currentCard);
		if (!text) {
			audioError = 'Kartu ini belum memiliki teks untuk dilafalkan.';
			return;
		}

		void speechPlayer.play(text).then((outcome) => {
			if (outcome === 'blocked') {
				audioError = 'Pemutaran audio diblokir browser. Coba klik tombol audio lagi.';
			}
		});
	}

	function resetForNextCard() {
		stopAudio();
		audioError = null;
		revealed = false;
		submitError = null;
		lastFailedRating = null;
		cardShownAt = Date.now();
		pendingIdempotencyKey = generateReviewIdempotencyKey();
	}

	function handleReveal() {
		if (!currentCard || revealed) return;
		revealed = true;
	}

	async function handleRate(rating: SrsRating) {
		if (!currentCard || !revealed || isSubmitting) return;

		isSubmitting = true;
		submittingRating = rating;
		submitError = null;

		const card = currentCard;
		const durationMs = clampDurationMs(Date.now() - cardShownAt);

		try {
			const result = await submitSrsReviewUseCase.exec(
				buildSubmitSrsReviewPayload(card, rating, durationMs, pendingIdempotencyKey)
			);

			const decrementDue = shouldDecrementDueCount(sessionState, card, result);
			sessionState = applyReviewResult(sessionState, card, result);
			showXpToast(result, 'Review SRS', 'srs');
			if (decrementDue) {
				srsSummaryContext?.decrementDue(1);
			}

			resetForNextCard();

			if (sessionState.queue.length === 0) {
				void srsSummaryContext?.refresh();
			}
		} catch (cause) {
			lastFailedRating = rating;
			submitError =
				cause instanceof HttpError
					? cause.message
					: 'Gagal mengirim hasil review. Periksa koneksi Anda lalu coba lagi.';
		} finally {
			isSubmitting = false;
			submittingRating = null;
		}
	}

	async function handleContinueNextBatch() {
		if (loadingNextBatch) return;
		loadingNextBatch = true;
		submitError = null;
		try {
			const nextSession = await getSrsSessionUseCase.exec();
			sessionState = createReviewSessionState(nextSession);
			resetForNextCard();
			void srsSummaryContext?.refresh();
		} catch (cause) {
			submitError =
				cause instanceof HttpError ? cause.message : 'Gagal memuat sesi review berikutnya.';
		} finally {
			loadingNextBatch = false;
		}
	}

	function isInteractiveTarget(target: EventTarget | null): boolean {
		if (!(target instanceof HTMLElement)) return false;
		const tag = target.tagName;
		return tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT' || target.isContentEditable;
	}

	onMount(() => {
		if (initialSummary) {
			srsSummaryContext?.setSummary(initialSummary);
		}

		speechPlayer = new JapaneseSpeechPlayer({
			onStateChange: (state) => {
				isPlayingAudio = state === 'loading' || state === 'playing';
			},
			onError: (message) => {
				audioError = message;
			}
		});

		function handleKeydown(event: KeyboardEvent) {
			if (event.ctrlKey || event.metaKey || event.altKey) return;
			if (isInteractiveTarget(event.target)) return;
			if (!currentCard || isSessionFinished || isEmptySession) return;

			if (!revealed && (event.code === 'Space' || event.key === 'Enter')) {
				event.preventDefault();
				handleReveal();
				return;
			}

			if (revealed && !isSubmitting) {
				if (event.key === '1') {
					event.preventDefault();
					void handleRate(1);
				} else if (event.key === '2') {
					event.preventDefault();
					void handleRate(2);
				} else if (event.key === '3') {
					event.preventDefault();
					void handleRate(3);
				} else if (event.key === '4') {
					event.preventDefault();
					void handleRate(4);
				} else if (event.key === 'r' || event.key === 'R') {
					event.preventDefault();
					handlePlayAudio();
				}
			}
		}

		window.addEventListener('keydown', handleKeydown);
		return () => {
			window.removeEventListener('keydown', handleKeydown);
			speechPlayer?.destroy();
		};
	});
</script>

<div class="mx-auto flex max-w-4xl flex-col gap-6 p-4 pb-12 sm:p-6 lg:p-8">
	<!-- Top Bar -->
	<div class="flex flex-wrap items-center justify-between gap-3">
		<PracticeBackLink fallback="/dashboard" />

		{#if !isEmptySession && !isSessionFinished}
			<div class="flex flex-wrap items-center justify-end gap-3">
				<JapaneseSpeechControls onChange={stopAudio} />
				<div class="flex items-center gap-3 text-xs font-medium text-muted-foreground">
					<span>
						Progres: <strong class="text-foreground">{progress.completed}/{progress.total}</strong>
					</span>
					<span aria-hidden="true">·</span>
					<span>
						Sisa antrean: <strong class="text-foreground">{sessionState.queue.length}</strong>
					</span>
				</div>
			</div>
		{/if}
	</div>

	{#if loadError}
		<div
			class="flex items-center gap-3 rounded-xl border border-destructive/20 bg-destructive/10 p-4 text-sm text-destructive"
			role="alert"
		>
			<AlertCircle class="size-5 shrink-0" />
			<p>{loadError}</p>
		</div>
	{/if}

	{#if isEmptySession}
		<Card.Root>
			<Card.Content class="flex flex-col items-center gap-5 px-6 py-12 text-center sm:px-10">
				{#if hasEnrolledTopics}
					<div
						class="flex size-16 items-center justify-center rounded-2xl bg-emerald-100 text-emerald-600 dark:bg-emerald-950/60 dark:text-emerald-400"
					>
						<CheckCircle2 class="size-8" />
					</div>
					<div class="space-y-1.5">
						<h1 class="text-2xl font-bold tracking-tight">Semua review hari ini selesai!</h1>
						<p class="max-w-md text-sm text-muted-foreground">
							Tidak ada kartu jatuh tempo atau kuota kata baru tersisa saat ini. Anda bisa menambah
							topik kotoba baru atau kembali lagi besok.
						</p>
					</div>
					<div class="flex flex-wrap items-center justify-center gap-3">
						<Button href="/dashboard" class="gap-2">
							<House class="size-4" />
							Kembali ke Dashboard
						</Button>
						<Button href={withPracticeCourse('/kotoba')} variant="outline" class="gap-2">
							<BookOpen class="size-4" />
							Pilih Topik Kotoba
						</Button>
					</div>
				{:else}
					<div
						class="flex size-16 items-center justify-center rounded-2xl bg-primary/10 text-primary-ink"
					>
						<BookOpen class="size-8" />
					</div>
					<div class="space-y-1.5">
						<h1 class="text-2xl font-bold tracking-tight">Belum ada topik untuk direview</h1>
						<p class="max-w-md text-sm text-muted-foreground">
							Daftarkan minimal satu topik kotoba terlebih dahulu untuk memulai sesi flashcard
							berbasis Spaced Repetition.
						</p>
					</div>
					<Button href={withPracticeCourse('/kotoba')} class="gap-2">
						<BookOpen class="size-4" />
						Pilih Topik Kotoba
					</Button>
				{/if}
			</Card.Content>
		</Card.Root>
	{:else if isSessionFinished}
		<SrsSessionSummary
			{sessionState}
			hasMoreCards={hasMoreCardsAfterBatch}
			{loadingNextBatch}
			onContinue={handleContinueNextBatch}
		/>
	{:else if currentCard}
		<div class="flex flex-col gap-5">
			<Progress value={progress.percent} max={100} class="h-2" />

			{#if submitError}
				<div
					class="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-destructive/20 bg-destructive/10 px-4 py-3 text-sm text-destructive"
					role="alert"
				>
					<div class="flex items-center gap-2.5">
						<AlertCircle class="size-4 shrink-0" />
						<span>{submitError}</span>
					</div>
					{#if lastFailedRating !== null}
						<Button
							type="button"
							size="sm"
							variant="outline"
							disabled={isSubmitting}
							onclick={() => lastFailedRating !== null && handleRate(lastFailedRating)}
							class="gap-1.5 border-destructive/30 text-destructive hover:bg-destructive/10"
						>
							<RefreshCw class="size-3.5" />
							Coba Lagi
						</Button>
					{/if}
				</div>
			{/if}

			<SrsFlashcard
				card={currentCard}
				{revealed}
				{isPlayingAudio}
				{audioError}
				onReveal={handleReveal}
				onPlayAudio={handlePlayAudio}
			/>

			{#if revealed}
				<SrsRatingBar
					intervals={currentCard.preview_intervals}
					disabled={isSubmitting}
					{submittingRating}
					onRate={(rating) => void handleRate(rating)}
				/>
			{/if}
		</div>
	{/if}
</div>
