<script lang="ts">
	import { env } from '$env/dynamic/public';
	import { Badge } from '$lib/components/ui/badge';
	import * as ScrollArea from '$lib/components/ui/scroll-area';
	import { Button } from '$lib/components/ui/button';
	import { cn } from '$lib/utils.js';
	import DOMPurify from 'isomorphic-dompurify';
	import {
		ArrowLeftIcon,
		ArrowRightIcon,
		CircleCheck as CheckCircle2Icon,
		CircleQuestionMark as CircleHelpIcon,
		Clock3Icon,
		TargetIcon
	} from '@lucide/svelte';
	import { onDestroy } from 'svelte';
	import type {
		QuestionSet,
		QuestionSkill
	} from '$features/question/domain/entities/question.entity';
	import { resolveLessonAudioUrl } from '$lib/lesson-audio';
	import { claimLessonMedia } from '$lib/lesson-media';
	import LessonReader from './lesson-reader.svelte';

	interface Props {
		lessonId?: string;
		title?: string;
		content?: string;
		questionSets?: QuestionSet[];
		moduleExams?: QuestionSet[];
		canStartModuleExam?: boolean;
		previousLessonTitle?: string;
		nextLessonTitle?: string;
		nextActionDisabled?: boolean;
		onPreviousLesson?: () => void;
		onNextLesson?: () => void;
		onQuestionSetSelect?: (questionSet: QuestionSet) => void | Promise<void>;
		startingQuestionSetId?: string | null;
		questionSetError?: string | null;
		isNextLessonLoading?: boolean;
	}

	interface LessonContentData {
		content: string;
		tips: string;
	}

	let {
		lessonId = '',
		title = 'Pengenalan Huruf Hiragana',
		content = '',
		questionSets = [],
		moduleExams = [],
		canStartModuleExam = false,
		previousLessonTitle,
		nextLessonTitle,
		nextActionDisabled = false,
		onPreviousLesson,
		onNextLesson,
		onQuestionSetSelect,
		startingQuestionSetId = null,
		questionSetError = null,
		isNextLessonLoading = false
	}: Props = $props();
	let hasIncompleteQuestionSets = $derived(
		questionSets.some((questionSet) => !questionSet.is_passed)
	);

	const skillLabels: Record<QuestionSkill, string> = {
		reading: 'Membaca',
		writing: 'Menulis',
		listening: 'Mendengar',
		speaking: 'Berbicara'
	};

	function formatTimeLimit(seconds?: number): string | null {
		if (!seconds) return null;

		const minutes = Math.ceil(seconds / 60);
		return `${minutes} menit`;
	}

	function parseContent(value: string): LessonContentData {
		try {
			const parsed: unknown = JSON.parse(value);

			if (typeof parsed === 'object' && parsed !== null) {
				const data = parsed as Record<string, unknown>;

				return {
					content: typeof data.content === 'string' ? data.content : '',
					tips: typeof data.tips === 'string' ? data.tips : ''
				};
			}
		} catch {
			// Konten lama dapat berupa HTML atau teks biasa, bukan JSON.
		}

		return { content: value, tips: '' };
	}

	let parsedContent = $derived(parseContent(content));
	let sanitizedContent = $derived(
		DOMPurify.sanitize(parsedContent.content, { ADD_TAGS: ['rb', 'rtc'] })
	);
	let activeAudio: HTMLAudioElement | null = null;
	let activeAudioButton: HTMLButtonElement | null = null;
	let renderedContent = '';
	let renderedLessonId = '';
	let releaseAudio: (() => void) | undefined;

	function resetActiveAudio(expectedAudio?: HTMLAudioElement): void {
		if (expectedAudio && activeAudio !== expectedAudio) return;

		if (activeAudio) {
			activeAudio.pause();
			activeAudio.currentTime = 0;
		}

		activeAudioButton?.classList.remove('is-playing');
		activeAudioButton?.setAttribute('aria-pressed', 'false');
		activeAudio = null;
		activeAudioButton = null;
		releaseAudio?.();
		releaseAudio = undefined;
	}

	async function handleContentClick(event: MouseEvent): Promise<void> {
		const target = event.target;
		if (!(target instanceof Element)) return;

		const button = target.closest<HTMLButtonElement>('button[data-play-audio]');
		if (!button) return;

		const audioContainer = button.closest<HTMLElement>('[data-audio]');
		const audioValue = audioContainer?.dataset.audio;
		if (!audioValue) return;

		if (activeAudio && activeAudioButton === button && !activeAudio.paused) {
			resetActiveAudio();
			return;
		}

		const audioUrl = resolveLessonAudioUrl(audioValue, env.PUBLIC_LESSON_AUDIO_BASE_URL ?? '');
		if (!audioUrl) {
			console.error(
				'PUBLIC_LESSON_AUDIO_BASE_URL belum dikonfigurasi atau data-audio tidak valid.'
			);
			return;
		}

		resetActiveAudio();
		releaseAudio = claimLessonMedia(resetActiveAudio);

		const audio = new Audio(audioUrl);
		activeAudio = audio;
		activeAudioButton = button;
		button.classList.add('is-playing');
		button.setAttribute('aria-pressed', 'true');

		audio.addEventListener('ended', () => resetActiveAudio(audio), { once: true });
		audio.addEventListener('error', () => resetActiveAudio(audio), { once: true });

		try {
			await audio.play();
		} catch (error) {
			resetActiveAudio(audio);
			console.error('Audio lesson gagal diputar.', error);
		}
	}

	function lessonAudio(node: HTMLElement): { destroy: () => void } {
		node.addEventListener('click', handleContentClick);

		return {
			destroy: () => node.removeEventListener('click', handleContentClick)
		};
	}

	$effect(() => {
		// Hentikan audio lama saat pengguna berpindah ke lesson lain.
		if (renderedContent === sanitizedContent && renderedLessonId === lessonId) return;
		renderedContent = sanitizedContent;
		renderedLessonId = lessonId;
		resetActiveAudio();
	});

	onDestroy(resetActiveAudio);
</script>

<div class="h-full min-w-0 flex-1 overflow-hidden bg-background">
	<ScrollArea.Root class="h-full" orientation="vertical">
		<article class="mx-auto max-w-341.5 px-6 pt-6 pb-10">
			<h1
				class="mb-7 pr-10 text-2xl leading-tight font-extrabold tracking-tight text-foreground md:pr-0"
			>
				{title}
			</h1>

			<div class="space-y-6 text-sm leading-relaxed text-foreground sm:text-base" use:lessonAudio>
				<LessonReader {lessonId} content={sanitizedContent} />

				{#if questionSets.length > 0}
					{#if questionSetError}
						<p class="text-sm text-red-600 dark:text-red-400" role="alert">
							{questionSetError}
						</p>
					{/if}
					<section class="my-6 space-y-3" aria-labelledby="question-set-heading">
						<div class="divide-y divide-border overflow-hidden rounded-2xl border border-dusk-950">
							{#each questionSets as questionSet (questionSet.id)}
								<div
									class="flex flex-col gap-3 bg-card px-5 py-4 sm:flex-row sm:items-center sm:justify-between"
								>
									<div class="min-w-0">
										<div
											class="flex items-start justify-between gap-2 sm:items-center sm:justify-start"
										>
											<h3 class="min-w-0 font-semibold text-card-foreground">
												{questionSet.title}
											</h3>
											{#if questionSet.is_passed}
												<Badge
													class="shrink-0 border-0 bg-emerald-100 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300"
												>
													<CheckCircle2Icon aria-hidden="true" />
													Lulus
												</Badge>
											{:else}
												<Badge variant="outline" class="shrink-0 text-muted-foreground">
													Belum Lulus
												</Badge>
											{/if}
										</div>
										{#if questionSet.skill}
											<p class="mt-1 text-xs text-muted-foreground">
												{skillLabels[questionSet.skill]}
											</p>
										{/if}
									</div>

									<div
										class="flex flex-wrap items-center justify-between gap-3 text-xs text-muted-foreground sm:shrink-0 sm:justify-end sm:gap-x-4"
									>
										<div class="flex flex-wrap items-center gap-x-4 gap-y-1.5">
											<span class="flex items-center gap-1.5">
												<CircleHelpIcon class="size-3.5" aria-hidden="true" />
												{questionSet.question_count} Soal
											</span>
											{#if formatTimeLimit(questionSet.time_limit_seconds) !== null}
												<span class="flex items-center gap-1.5">
													<Clock3Icon class="size-3.5" aria-hidden="true" />
													{formatTimeLimit(questionSet.time_limit_seconds)}
												</span>
											{/if}
											<span class="flex items-center gap-1.5">
												<TargetIcon class="size-3.5" aria-hidden="true" />
												KKM {questionSet.passing_score}
											</span>
										</div>
										<Button
											size="sm"
											variant={questionSet.is_passed ? 'outline' : 'default'}
											disabled={startingQuestionSetId !== null}
											isLoading={startingQuestionSetId === questionSet.id}
											onclick={() => onQuestionSetSelect?.(questionSet)}
											class="ml-auto shrink-0 sm:ml-0"
										>
											{questionSet.is_passed ? 'Lihat soal' : 'Kerjakan'}
										</Button>
									</div>
								</div>
							{/each}
						</div>
					</section>
				{/if}

				{#if parsedContent.tips}
					<blockquote
						class="my-6 rounded-2xl border border-amber-300 bg-amber-50/80 p-4 text-sm text-amber-800 dark:border-amber-700 dark:bg-amber-950/30 dark:text-amber-200"
					>
						<p class="m-0 flex items-start gap-2">
							<span aria-hidden="true" class="shrink-0">💡</span>
							<span>
								<strong class="font-bold">Tips:</strong>
								{parsedContent.tips}
							</span>
						</p>
					</blockquote>
				{/if}

				{#if moduleExams.length > 0}
					<section
						class="my-6 space-y-3 rounded-2xl border border-border bg-background p-5"
						aria-label="Ujian akhir module"
					>
						<h2 class="text-lg font-bold text-dusk-900">Ujian akhir module</h2>
						{#if !canStartModuleExam}
							<p class="text-sm text-dusk-600">
								Selesaikan seluruh lesson dalam module ini untuk membuka ujian.
							</p>
						{/if}
						{#each moduleExams as exam (exam.id)}
							<div class="flex flex-wrap items-center justify-between gap-3 rounded-lg bg-card p-3">
								<div>
									<p class="font-semibold">{exam.title}</p>
									<p class="text-sm text-muted-foreground">
										{exam.skill === 'writing' ? 'Writing' : 'Reading'} · {exam.question_count} soal ·
										{exam.is_passed ? 'Lulus' : 'Belum lulus'}
									</p>
								</div>
								<Button
									size="sm"
									disabled={!canStartModuleExam || startingQuestionSetId !== null}
									onclick={() => onQuestionSetSelect?.(exam)}
								>
									{exam.is_passed ? 'Kerjakan Lagi' : 'Mulai Ujian'}
								</Button>
							</div>
						{/each}
					</section>
				{/if}

				{#if previousLessonTitle || nextLessonTitle}
					<div
						class={cn('flex items-center gap-4 pt-4', {
							'justify-between': Boolean(previousLessonTitle && nextLessonTitle),
							'justify-start': Boolean(!nextLessonTitle),
							'justify-end': Boolean(!previousLessonTitle && nextLessonTitle)
						})}
					>
						{#if previousLessonTitle}
							<Button variant="outline" type="button" onclick={onPreviousLesson}>
								<ArrowLeftIcon class="mr-2 size-4" />
								{previousLessonTitle}
							</Button>
						{/if}

						{#if nextLessonTitle}
							<Button
								variant="outline"
								type="button"
								disabled={isNextLessonLoading || hasIncompleteQuestionSets || nextActionDisabled}
								isLoading={isNextLessonLoading}
								onclick={onNextLesson}
							>
								{nextLessonTitle}
								<ArrowRightIcon class="ml-2 size-4" />
							</Button>
						{/if}
					</div>
				{/if}
			</div>
		</article>
	</ScrollArea.Root>
</div>
