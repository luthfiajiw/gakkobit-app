<script lang="ts">
	import BackLink from '$lib/components/back-link.svelte';
	import { withPracticeCourse } from '$lib/navigation/practice-library';
	import { onMount } from 'svelte';
	import { resolve } from '$app/paths';
	import DOMPurify from 'isomorphic-dompurify';
	import { activityRepository } from '$dependencies/activity.dependency';
	import { showXpToast } from '$features/activity/presentation/models/activity-xp-toast.model';
	import JapaneseSpeechControls from '$lib/components/japanese-speech-controls.svelte';
	import { Badge } from '$lib/components/ui/badge/index.js';
	import { Button } from '$lib/components/ui/button/index.js';
	import * as Card from '$lib/components/ui/card/index.js';
	import { JapaneseSpeechPlayer } from '$lib/japanese-speech';
	import type { GrammarExample, GrammarPointDetail } from '../../domain/entities/grammar.entity';
	import GrammarExercises from '../components/grammar-exercises.svelte';
	import { annotateFuriganaHighlights } from '../models/grammar-highlight.model';
	import PronunciationPracticeDialog, {
		type SpeakingPracticeTarget
	} from '$features/speaking/presentation/components/pronunciation-practice-dialog.svelte';
	import { grammarExampleItemKey } from '$features/speaking/domain/entities/speaking.entity';
	import {
		ArrowUpRight,
		BookOpen,
		CircleCheck as CheckCircle2,
		Lightbulb,
		Link as Link2,
		Mic,
		Square,
		Volume2
	} from '@lucide/svelte';

	interface Props {
		detail: GrammarPointDetail;
	}

	let { detail }: Props = $props();

	let playingExampleId = $state<string | null>(null);
	let audioError = $state<string | null>(null);
	let speechPlayer: JapaneseSpeechPlayer | undefined;
	let practiceXpMessage = $state<string | null>(null);
	let recordingPractice = $state(false);
	let speakingOpen = $state(false);
	let speakingTarget = $state<SpeakingPracticeTarget | null>(null);

	function openSpeakingPractice(example: GrammarExample) {
		const text = example.japanese.trim();
		if (!text) return;
		stopAudio();
		speakingTarget = {
			sourceType: 'grammar',
			itemKey: grammarExampleItemKey(example.id),
			level: detail.level,
			referenceText: text,
			furigana: example.furigana,
			translationId: example.indonesian
		};
		speakingOpen = true;
	}

	const sanitizedExplanation = $derived(
		detail.explanation_html ? DOMPurify.sanitize(detail.explanation_html) : ''
	);
	const sanitizedNotes = $derived(detail.notes_html ? DOMPurify.sanitize(detail.notes_html) : '');

	function stopAudio() {
		speechPlayer?.stop();
		playingExampleId = null;
	}

	function handlePlayExample(example: GrammarExample) {
		if (!speechPlayer) return;
		audioError = null;
		if (playingExampleId === example.id) {
			stopAudio();
			return;
		}
		const text = example.japanese.trim();
		if (!text) return;
		playingExampleId = example.id;
		void speechPlayer.play(text).then((outcome) => {
			if (outcome === 'blocked') {
				audioError = 'Pemutaran audio diblokir browser. Coba klik tombol audio lagi.';
				playingExampleId = null;
			}
		});
	}

	async function recordSolvedQuestion(type: 'sentence_order' | 'grammar_star', attempts: number) {
		try {
			await activityRepository.completePractice({
				kind: 'grammar_practice',
				item_id: detail.id,
				completion_id: crypto.randomUUID(),
				exercise_type: type,
				attempt_count: attempts
			});
		} catch {
			practiceXpMessage = 'Jawaban benar, tetapi riwayat latihan gagal disimpan.';
		}
	}

	async function handlePracticeComplete() {
		if (recordingPractice) return;
		recordingPractice = true;
		try {
			const result = await activityRepository.completePractice({
				kind: 'grammar_practice',
				item_id: detail.id,
				completion_id: crypto.randomUUID()
			});
			if (result.recorded && result.xp_awarded > 0) {
				showXpToast(result, `Latihan bunpou ${detail.pattern}`);
				practiceXpMessage = `+${result.xp_awarded} XP tercatat untuk latihan pola ini hari ini!`;
			} else {
				practiceXpMessage =
					'Latihan selesai! XP harian untuk pola tata bahasa ini sudah tercatat hari ini.';
			}
		} catch {
			// Practice feedback remains usable even if XP request fails transiently.
		} finally {
			recordingPractice = false;
		}
	}

	onMount(() => {
		speechPlayer = new JapaneseSpeechPlayer({
			onStateChange: (state) => {
				if (state !== 'loading' && state !== 'playing') {
					playingExampleId = null;
				}
			},
			onError: (message) => {
				audioError = message;
				playingExampleId = null;
			}
		});
		return () => {
			speechPlayer?.destroy();
		};
	});
</script>

<div class="mx-auto flex max-w-5xl flex-col gap-6 px-4 py-6 sm:px-6 sm:py-8 lg:px-8">
	<div class="flex flex-wrap items-center justify-between gap-3">
		<BackLink href={withPracticeCourse(resolve('/(protected)/bunpou/topics/[id]', { id: detail.topic_id }))} label={`Kembali ke ${detail.topic_title}`} />
		<JapaneseSpeechControls onChange={stopAudio} />
	</div>

	<!-- Pattern Hero + Connection Formula -->
	<Card.Root>
		<Card.Content class="flex flex-col gap-5 p-6">
			<div class="space-y-2">
				<div class="flex flex-wrap items-center gap-2">
					<Badge variant="default" class="text-xs font-bold">{detail.level}</Badge>
					<span class="text-xs font-medium text-muted-foreground">{detail.topic_title}</span>
				</div>
				<h1 class="text-3xl font-bold tracking-tight text-foreground sm:text-4xl" lang="ja">
					{detail.pattern}
				</h1>
				<p class="text-lg font-semibold text-primary-ink sm:text-xl">{detail.meaning_short}</p>
			</div>

			{#if detail.formula.length > 0}
				<div
					class="rounded-xl border border-sky-200/80 bg-sky-50/50 p-4 dark:border-sky-900/50 dark:bg-sky-950/30"
				>
					<p class="text-xs font-semibold tracking-wider text-sky-900 uppercase dark:text-sky-300">
						Rumus Koneksi
					</p>
					<ul class="mt-2 space-y-1.5 text-sm font-medium text-foreground">
						{#each detail.formula as row, idx (idx)}
							<li class="flex items-center gap-2">
								<span class="size-1.5 shrink-0 rounded-full bg-primary"></span>
								<span>{row}</span>
							</li>
						{/each}
					</ul>
				</div>
			{/if}
		</Card.Content>
	</Card.Root>

	<!-- Explanation & Notes HTML -->
	{#if sanitizedExplanation}
		<Card.Root>
			<Card.Header class="border-b pb-4">
				<Card.Title class="flex items-center gap-2 text-lg">
					<BookOpen class="size-5 text-primary-ink" aria-hidden="true" />
					Penjelasan
				</Card.Title>
			</Card.Header>
			<Card.Content class="prose prose-sm dark:prose-invert max-w-none pt-5 leading-relaxed">
				<!-- eslint-disable-next-line svelte/no-at-html-tags -->
				{@html sanitizedExplanation}
			</Card.Content>
		</Card.Root>
	{/if}

	{#if sanitizedNotes}
		<Card.Root
			class="border-amber-200/80 bg-amber-50/30 dark:border-amber-900/50 dark:bg-amber-950/20"
		>
			<Card.Header class="border-b border-amber-200/60 pb-3 dark:border-amber-900/40">
				<Card.Title class="flex items-center gap-2 text-base text-amber-950 dark:text-amber-200">
					<Lightbulb class="size-4 text-amber-600 dark:text-amber-400" aria-hidden="true" />
					Catatan Penting
				</Card.Title>
			</Card.Header>
			<Card.Content class="prose prose-sm dark:prose-invert max-w-none pt-4 leading-relaxed">
				<!-- eslint-disable-next-line svelte/no-at-html-tags -->
				{@html sanitizedNotes}
			</Card.Content>
		</Card.Root>
	{/if}

	<!-- Examples with Furigana, Highlight, and TTS -->
	<Card.Root>
		<Card.Header class="border-b pb-4">
			<Card.Title class="text-lg">Contoh Kalimat ({detail.examples.length})</Card.Title>
			<Card.Description>
				Bagian pola tata bahasa ditandai secara khusus dan dapat diputar audionya.
			</Card.Description>
		</Card.Header>
		<Card.Content class="flex flex-col gap-4 pt-5">
			{#if audioError}
				<p class="text-xs text-amber-700 dark:text-amber-300" role="status">{audioError}</p>
			{/if}

			{#if detail.examples.length > 0}
				<ul class="divide-y divide-border/60">
					{#each detail.examples as example (example.id)}
						{@const segments = annotateFuriganaHighlights(
							example.japanese,
							example.furigana,
							example.highlight_start,
							example.highlight_end,
							example.highlight_text
						)}
						{@const isPlaying = playingExampleId === example.id}
						<li
							class="flex flex-col justify-between gap-3 py-4 first:pt-0 last:pb-0 sm:flex-row sm:items-start"
						>
							<div class="space-y-1.5">
								<p class="text-lg leading-relaxed font-medium text-foreground" lang="ja">
									{#each segments as seg, segIdx (segIdx)}
										{#if seg.highlighted}
											<mark
												class="rounded bg-primary/15 px-1 py-0.5 font-bold text-primary-ink"
												data-grammar-highlight
											>
												{#if seg.reading}
													<ruby>
														{seg.text}
														<rp>(</rp>
														<rt class="text-[10px] font-medium text-primary-ink/80">
															{seg.reading}
														</rt>
														<rp>)</rp>
													</ruby>
												{:else}
													{seg.text}
												{/if}
											</mark>
										{:else if seg.reading}
											<ruby>
												{seg.text}
												<rp>(</rp>
												<rt class="text-[10px] text-muted-foreground">{seg.reading}</rt>
												<rp>)</rp>
											</ruby>
										{:else}
											{seg.text}
										{/if}
									{/each}
								</p>
								<p class="text-sm text-muted-foreground">{example.indonesian}</p>
							</div>

							<div class="flex shrink-0 flex-wrap items-center gap-1.5 self-start">
								<Button
									type="button"
									variant="outline"
									size="sm"
									aria-pressed={isPlaying}
									onclick={() => handlePlayExample(example)}
									class="gap-1.5"
								>
									{#if isPlaying}
										<Square class="size-3.5 fill-current" />
										Hentikan
									{:else}
										<Volume2 class="size-4" />
										Dengarkan
									{/if}
								</Button>
								<Button
									type="button"
									variant="outline"
									size="sm"
									data-practice-grammar-example={example.id}
									onclick={() => openSpeakingPractice(example)}
									class="gap-1.5"
								>
									<Mic class="size-4" aria-hidden="true" />
									Latih Pelafalan
								</Button>
							</div>
						</li>
					{/each}
				</ul>
			{:else}
				<p class="py-6 text-center text-sm text-muted-foreground">
					Belum ada contoh kalimat untuk pola ini.
				</p>
			{/if}
		</Card.Content>
	</Card.Root>

	<!-- Interactive Exercises -->
	<div class="flex flex-col gap-3">
		<GrammarExercises
			grammarPointId={detail.id}
			examples={detail.examples}
			onPracticeComplete={() => void handlePracticeComplete()}
			onQuestionSolved={recordSolvedQuestion}
		/>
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

	<!-- Related Grammar Points -->
	{#if detail.related_points.length > 0}
		<Card.Root>
			<Card.Header class="border-b pb-4">
				<Card.Title class="flex items-center gap-2 text-lg">
					<Link2 class="size-5 text-primary-ink" aria-hidden="true" />
					Pola Tata Bahasa Terkait
				</Card.Title>
			</Card.Header>
			<Card.Content class="grid grid-cols-1 gap-3 pt-4 sm:grid-cols-2">
				{#each detail.related_points as related (related.id)}
					<a
						href={withPracticeCourse(resolve('/(protected)/bunpou/points/[id]', { id: related.id }))}
						class="flex items-center justify-between gap-3 rounded-xl border bg-muted/20 p-3.5 transition hover:border-primary/40 hover:bg-primary/5"
					>
						<div class="min-w-0 space-y-0.5">
							<div class="flex items-center gap-2">
								<Badge variant="outline" class="text-[11px]">{related.level}</Badge>
								<span class="truncate font-bold text-foreground" lang="ja">{related.pattern}</span>
							</div>
							<p class="truncate text-xs text-muted-foreground">{related.meaning_short}</p>
						</div>
						<ArrowUpRight class="size-4 shrink-0 text-primary-ink" aria-hidden="true" />
					</a>
				{/each}
			</Card.Content>
		</Card.Root>
	{/if}
</div>

<PronunciationPracticeDialog bind:open={speakingOpen} target={speakingTarget} />
