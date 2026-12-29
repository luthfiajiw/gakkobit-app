<script lang="ts">
	import BackLink from '$lib/components/back-link.svelte';
	import { withPracticeCourse } from '$lib/navigation/practice-library';
	import { onMount } from 'svelte';
	import { SvelteSet } from 'svelte/reactivity';
	import { resolve } from '$app/paths';
	import type { ResolvedPathname } from '$app/types';
	import { activityRepository } from '$dependencies/activity.dependency';
	import { showXpToast } from '$features/activity/presentation/models/activity-xp-toast.model';
	import JapaneseSpeechControls from '$lib/components/japanese-speech-controls.svelte';
	import { Badge } from '$lib/components/ui/badge/index.js';
	import { Button } from '$lib/components/ui/button/index.js';
	import * as Card from '$lib/components/ui/card/index.js';
	import { JapaneseSpeechPlayer } from '$lib/japanese-speech';
	import { cn } from '$lib/utils.js';
	import type {
		ReadingDetail,
		ReadingSentence,
		ReadingToken
	} from '../../domain/entities/reading.entity';
	import ReadingQuiz from '../components/reading-quiz.svelte';
	import PronunciationPracticeDialog, {
		type SpeakingPracticeTarget
	} from '$features/speaking/presentation/components/pronunciation-practice-dialog.svelte';
	import { readingSentenceItemKey } from '$features/speaking/domain/entities/speaking.entity';
	import {
		isInteractiveReadingToken,
		loadFuriganaPreference,
		makeTokenKey,
		saveFuriganaPreference,
		shouldShowTokenFurigana
	} from '../models/reading-reader.model';
	import {
		BookBookmark as BookMarked,
		CircleCheck as CheckCircle2,
		ChevronDown,
		ChevronUp,
		Eye,
		EyeOff,
		Languages,
		Mic,
		Square,
		Volume2,
		X
	} from '@lucide/svelte';

	interface Props {
		detail: ReadingDetail;
	}

	let { detail }: Props = $props();

	let showFurigana = $state(true);
	let peekedTokenKeys = new SvelteSet<string>();
	let selectedToken = $state<{
		key: string;
		token: ReadingToken;
	} | null>(null);
	let openTranslations = $state<Record<number, boolean>>({});

	let playingKey = $state<string | null>(null);
	let audioError = $state<string | null>(null);
	let speechPlayer: JapaneseSpeechPlayer | undefined;

	let practiceXpMessage = $state<string | null>(null);
	let recordingPractice = $state(false);
	let completedToday = $derived(detail.completed_today);
	let speakingOpen = $state(false);
	let speakingTarget = $state<SpeakingPracticeTarget | null>(null);

	function openSentencePractice(pIdx: number, sIdx: number, sentence: ReadingSentence) {
		const text = sentence.text.trim();
		if (!text) return;
		stopAudio();
		speakingTarget = {
			sourceType: 'reading',
			itemKey: readingSentenceItemKey(detail.id, pIdx, sIdx),
			level: detail.level,
			referenceText: text,
			furigana: sentence.tokens.map((token) => ({
				text: token.surface,
				...(token.reading ? { reading: token.reading } : {})
			}))
		};
		speakingOpen = true;
	}

	const backHref = $derived(
		`${resolve('/dokkai')}?level=${encodeURIComponent(detail.level)}` as ResolvedPathname
	);

	function handleToggleGlobalFurigana() {
		const next = !showFurigana;
		showFurigana = next;
		saveFuriganaPreference(next);
		if (next) {
			peekedTokenKeys.clear();
		}
	}

	function handleTokenClick(key: string, token: ReadingToken) {
		if (!showFurigana && token.reading) {
			peekedTokenKeys.add(key);
		}
		selectedToken = selectedToken?.key === key ? null : { key, token };
	}

	function toggleTranslation(paragraphIdx: number) {
		openTranslations = {
			...openTranslations,
			[paragraphIdx]: !openTranslations[paragraphIdx]
		};
	}

	function stopAudio() {
		speechPlayer?.stop();
		playingKey = null;
	}

	function playJapaneseText(key: string, text: string) {
		if (!speechPlayer) return;
		audioError = null;
		if (playingKey === key) {
			stopAudio();
			return;
		}
		const trimmed = text.trim();
		if (!trimmed) return;
		playingKey = key;
		void speechPlayer.play(trimmed).then((outcome) => {
			if (outcome === 'blocked') {
				audioError = 'Pemutaran audio diblokir browser. Coba klik tombol audio lagi.';
				playingKey = null;
			}
		});
	}

	let manualCompletionId: string | undefined;
	async function recordReadingComplete(manual = false) {
		if (recordingPractice) return;
		recordingPractice = true;
		try {
			if (manual) manualCompletionId ??= crypto.randomUUID();
			const result = await activityRepository.completePractice({
				kind: 'reading_complete',
				item_id: detail.id,
				...(manual ? { completion_id: manualCompletionId } : {})
			});
			if (manual) manualCompletionId = undefined;
			completedToday = true;
			if (result.recorded && result.xp_awarded > 0) {
				showXpToast(result, `Bacaan ${detail.title} selesai`);
				practiceXpMessage = `+${result.xp_awarded} XP tercatat untuk penyelesaian bacaan hari ini!`;
			} else {
				practiceXpMessage = 'Bacaan selesai! XP harian untuk bacaan ini sudah tercatat hari ini.';
			}
		} catch {
			// Keep quiz and reader fully usable even if XP request fails transiently.
		} finally {
			recordingPractice = false;
		}
	}

	onMount(() => {
		showFurigana = loadFuriganaPreference();
		speechPlayer = new JapaneseSpeechPlayer({
			onStateChange: (state) => {
				if (state !== 'loading' && state !== 'playing') {
					playingKey = null;
				}
			},
			onError: (message) => {
				audioError = message;
				playingKey = null;
			}
		});
		return () => {
			speechPlayer?.destroy();
		};
	});
</script>

<div class="mx-auto flex max-w-5xl flex-col gap-6 px-4 py-6 sm:px-6 sm:py-8 lg:px-8">
	<div class="flex flex-wrap items-center justify-between gap-3">
		<BackLink href={withPracticeCourse(backHref)} label="Kembali ke Daftar Dokkai" />
		<JapaneseSpeechControls onChange={stopAudio} />
	</div>

	<!-- Header & Reader Controls -->
	<Card.Root>
		<Card.Content class="flex flex-col gap-4 p-6">
			<div class="flex flex-wrap items-start justify-between gap-3">
				<div class="space-y-1.5">
					<div class="flex flex-wrap items-center gap-2">
						<Badge variant="default" class="text-xs font-bold">{detail.level}</Badge>
						<span class="text-xs font-medium text-muted-foreground tabular-nums">
							{detail.char_count} karakter · {detail.annotation.paragraphs.length} paragraf
						</span>
						{#if completedToday}
							<Badge
								variant="outline"
								class="gap-1 border-emerald-200 bg-emerald-50 text-xs font-semibold text-emerald-700 dark:border-emerald-900 dark:bg-emerald-950/40 dark:text-emerald-300"
							>
								<CheckCircle2 class="size-3.5" />
								Selesai Hari Ini
							</Badge>
						{/if}
					</div>
					<h1 class="text-2xl font-bold tracking-tight text-foreground sm:text-3xl">
						{detail.title}
					</h1>
				</div>

				<div class="flex flex-wrap items-center gap-2">
					<Button
						type="button"
						variant={showFurigana ? 'secondary' : 'outline'}
						size="sm"
						aria-pressed={showFurigana}
						onclick={handleToggleGlobalFurigana}
						class="gap-1.5"
						data-furigana-toggle
					>
						{#if showFurigana}
							<Eye class="size-4" />
							Furigana: Aktif
						{:else}
							<EyeOff class="size-4" />
							Furigana: Mati
						{/if}
					</Button>

					<Button
						type="button"
						variant="outline"
						size="sm"
						aria-pressed={playingKey === 'full'}
						onclick={() => playJapaneseText('full', detail.body_raw)}
						class="gap-1.5"
					>
						{#if playingKey === 'full'}
							<Square class="size-3.5 fill-current" />
							Hentikan Audio
						{:else}
							<Volume2 class="size-4" />
							Putar Seluruh Teks
						{/if}
					</Button>
				</div>
			</div>

			<p class="text-xs text-muted-foreground">
				Klik kata mana saja di dalam teks untuk melihat bacaan, bentuk dasar, dan artinya dalam
				bahasa Indonesia.
			</p>

			{#if audioError}
				<p class="text-xs text-amber-700 dark:text-amber-300" role="status">{audioError}</p>
			{/if}
		</Card.Content>
	</Card.Root>

	<!-- Token Meaning Popup Bar -->
	{#if selectedToken}
		<Card.Root
			class="sticky top-2 z-20 border-primary/40 bg-card/95 shadow-md backdrop-blur"
			data-token-popup
		>
			<Card.Content class="flex flex-wrap items-start justify-between gap-4 py-4">
				<div class="space-y-1.5">
					<div class="flex flex-wrap items-baseline gap-2.5">
						<span class="text-2xl font-bold text-foreground" lang="ja">
							{selectedToken.token.surface}
						</span>
						{#if selectedToken.token.reading}
							<span class="text-sm font-medium text-muted-foreground" lang="ja">
								({selectedToken.token.reading})
							</span>
						{/if}
						{#if selectedToken.token.pos}
							<Badge variant="outline" class="text-[11px]">{selectedToken.token.pos}</Badge>
						{/if}
						{#if selectedToken.token.vocabulary_id}
							<Badge
								variant="outline"
								class="gap-1 border-dusk-200 bg-dusk-50 text-[11px] font-semibold text-dusk-700 dark:border-dusk-800 dark:bg-dusk-950/50 dark:text-dusk-300"
								data-kotoba-match
							>
								<BookMarked class="size-3" />
								Kotoba
							</Badge>
						{/if}
					</div>

					<p class="text-base font-bold text-primary-ink">
						{selectedToken.token.gloss_id || 'Belum ada arti tercatat untuk kata ini.'}
					</p>

					{#if selectedToken.token.base && selectedToken.token.base !== selectedToken.token.surface}
						<p class="text-xs text-muted-foreground">
							Bentuk dasar: <span class="font-medium text-foreground" lang="ja">
								{selectedToken.token.base}
							</span>
						</p>
					{/if}
				</div>

				<Button
					type="button"
					variant="ghost"
					size="icon"
					aria-label="Tutup popup arti kata"
					onclick={() => (selectedToken = null)}
				>
					<X class="size-4" />
				</Button>
			</Card.Content>
		</Card.Root>
	{/if}

	<!-- Annotated Reading Passage -->
	<div class="flex flex-col gap-5">
		{#each detail.annotation.paragraphs as paragraph, pIdx (paragraph.index)}
			{@const translation = detail.translations[pIdx] ?? ''}
			{@const isTranslationOpen = Boolean(openTranslations[pIdx])}
			<Card.Root>
				<Card.Content class="flex flex-col gap-4 p-6">
					<div class="space-y-4">
						{#each paragraph.sentences as sentence, sIdx (sIdx)}
							{@const sentenceKey = `s:${pIdx}:${sIdx}`}
							{@const isSentencePlaying = playingKey === sentenceKey}
							<div class="flex items-start justify-between gap-3">
								<p
									class="text-lg leading-[2.3] text-foreground sm:text-xl sm:leading-[2.4]"
									lang="ja"
								>
									{#each sentence.tokens as token, tIdx (tIdx)}
										{@const key = makeTokenKey(pIdx, sIdx, tIdx)}
										{@const showRuby = shouldShowTokenFurigana(
											token,
											showFurigana,
											peekedTokenKeys,
											key
										)}
										{@const interactive = isInteractiveReadingToken(token)}
										{@const isSelected = selectedToken?.key === key}
										{#if interactive}
											<button
												type="button"
												onclick={() => handleTokenClick(key, token)}
												data-reading-token={key}
												class={cn(
													'inline rounded px-0.5 transition-colors hover:bg-primary/15 focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none',
													isSelected && 'bg-primary/20 text-primary-ink',
													token.gloss_id &&
														'underline decoration-primary/30 decoration-dotted underline-offset-4'
												)}
											>
												{#if showRuby && token.reading}
													<ruby>
														{token.surface}
														<rp>(</rp>
														<rt class="text-[11px] font-medium text-muted-foreground">
															{token.reading}
														</rt>
														<rp>)</rp>
													</ruby>
												{:else}
													{token.surface}
												{/if}
											</button>
										{:else}
											<span>{token.surface}</span>
										{/if}
									{/each}
								</p>

								<div class="mt-1 flex shrink-0 items-center gap-1">
									<Button
										type="button"
										variant="ghost"
										size="icon"
										class="size-8 text-muted-foreground hover:text-primary-ink"
										aria-label={`Putar kalimat ${sIdx + 1}`}
										aria-pressed={isSentencePlaying}
										onclick={() => playJapaneseText(sentenceKey, sentence.text)}
									>
										{#if isSentencePlaying}
											<Square class="size-3.5 fill-current text-primary-ink" />
										{:else}
											<Volume2 class="size-4" />
										{/if}
									</Button>
									<Button
										type="button"
										variant="ghost"
										size="icon"
										class="size-8 text-muted-foreground hover:text-primary-ink"
										aria-label={`Latih pelafalan kalimat ${sIdx + 1}`}
										title="Latih pelafalan kalimat"
										data-practice-reading-sentence={readingSentenceItemKey(detail.id, pIdx, sIdx)}
										onclick={() => openSentencePractice(pIdx, sIdx, sentence)}
									>
										<Mic class="size-4" aria-hidden="true" />
									</Button>
								</div>
							</div>
						{/each}
					</div>

					{#if translation}
						<div class="border-t border-border/60 pt-3">
							<Button
								type="button"
								variant="ghost"
								size="sm"
								onclick={() => toggleTranslation(pIdx)}
								class="h-8 gap-1.5 px-2 text-xs text-muted-foreground hover:text-foreground"
								aria-expanded={isTranslationOpen}
							>
								<Languages class="size-3.5" aria-hidden="true" />
								{isTranslationOpen ? 'Sembunyikan Terjemahan' : 'Lihat Terjemahan Paragraf'}
								{#if isTranslationOpen}
									<ChevronUp class="size-3.5" />
								{:else}
									<ChevronDown class="size-3.5" />
								{/if}
							</Button>

							{#if isTranslationOpen}
								<p
									class="mt-2 rounded-xl border bg-muted/35 px-4 py-3 text-sm leading-relaxed text-muted-foreground"
								>
									{translation}
								</p>
							{/if}
						</div>
					{/if}
				</Card.Content>
			</Card.Root>
		{/each}
	</div>

	<!-- Comprehension Quiz or Complete Reading CTA -->
	<div class="flex flex-col gap-3">
		{#if detail.questions.length > 0}
			<ReadingQuiz
				readingId={detail.id}
				questions={detail.questions}
				onComplete={() => void recordReadingComplete()}
			/>
		{:else}
			<Card.Root>
				<Card.Content class="flex flex-wrap items-center justify-between gap-3 py-5">
					<p class="text-sm text-muted-foreground">
						Sudah selesai membaca seluruh teks? Catat progres harian Anda (+2 XP).
					</p>
					<Button
						type="button"
						disabled={recordingPractice}
						onclick={() => void recordReadingComplete(true)}
						class="gap-2"
					>
						<CheckCircle2 class="size-4" />
						Tandai Selesai Membaca
					</Button>
				</Card.Content>
			</Card.Root>
		{/if}

		{#if practiceXpMessage}
			<div
				class="flex items-center gap-2 rounded-xl border border-emerald-200 bg-emerald-50/80 px-3.5 py-2.5 text-xs font-medium text-emerald-800 dark:border-emerald-900 dark:bg-emerald-950/40 dark:text-emerald-200"
				role="status"
			>
				<CheckCircle2 class="size-4 shrink-0" aria-hidden="true" />
				<span>{practiceXpMessage}</span>
			</div>
		{/if}
	</div>
</div>

<PronunciationPracticeDialog bind:open={speakingOpen} target={speakingTarget} />
