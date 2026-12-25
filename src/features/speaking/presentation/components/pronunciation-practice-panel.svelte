<script lang="ts">
	import { onMount } from 'svelte';
	import {
		getSpeakingQuotaUseCase,
		issueSpeakingAssessmentTokenUseCase,
		listShadowingItemsUseCase,
		recordSpeakingResultUseCase
	} from '$dependencies/speaking.dependency';
	import { showXpToast } from '$features/activity/presentation/models/activity-xp-toast.model';
	import { Badge } from '$lib/components/ui/badge/index.js';
	import { Button } from '$lib/components/ui/button/index.js';
	import { Progress } from '$lib/components/ui/progress/index.js';
	import { JapaneseSpeechPlayer } from '$lib/japanese-speech';
	import {
		BrowserPronunciationAssessor,
		PronunciationAssessorError,
		type ActiveRecordingSession,
		type PronunciationAssessmentOutput
	} from '$lib/speaking/pronunciation-assessor';
	import {
		SPEAKING_SOURCE_LABELS,
		SpeakingApiError,
		type RecordSpeakingResultData,
		type SpeakingFurigana,
		type SpeakingSourceType
	} from '../../domain/entities/speaking.entity';
	import type { SpeakingRepository } from '../../domain/repositories/speaking.repository';
	import {
		formatSpeakingScore,
		scoreBadgeTone,
		scoreStatusLabel,
		wordErrorLabel
	} from '../models/shadowing-practice.model';
	import {
		CircleExclamationPoint as AlertCircle,
		Award,
		LoaderCircle as Loader2,
		Mic,
		Square,
		Trophy,
		Volume2
	} from '@lucide/svelte';

	interface Props {
		sourceType: SpeakingSourceType;
		itemKey: string;
		level?: string;
		referenceText: string;
		furigana?: SpeakingFurigana[];
		translationId?: string;
		audioUrl?: string;
		initialBestScore?: number | null;
		initialAttemptsCount?: number;
		repository?: SpeakingRepository;
		assessor?: BrowserPronunciationAssessor;
		onResultRecorded?: (data: RecordSpeakingResultData) => void;
	}

	const defaultSpeakingRepository: SpeakingRepository = {
		getQuota: () => getSpeakingQuotaUseCase.exec(),
		issueAssessmentToken: () => issueSpeakingAssessmentTokenUseCase.exec(),
		recordResult: (payload) => recordSpeakingResultUseCase.exec(payload),
		listShadowing: (query) => listShadowingItemsUseCase.exec(query)
	};

	let {
		sourceType,
		itemKey,
		level = '',
		referenceText,
		furigana = [],
		translationId = '',
		audioUrl = '',
		initialBestScore = null,
		initialAttemptsCount = 0,
		repository = defaultSpeakingRepository,
		assessor: providedAssessor,
		onResultRecorded
	}: Props = $props();

	let phase = $state<'idle' | 'starting' | 'recording' | 'evaluating' | 'done'>('idle');
	let countdownSeconds = $state(15);
	let maxSeconds = $state(15);
	let errorMessage = $state('');
	let assessment = $state<PronunciationAssessmentOutput | null>(null);
	let recordedData = $state<RecordSpeakingResultData | null>(null);
	let bestScore = $derived(recordedData?.best_overall_score ?? initialBestScore);
	let attemptsCount = $derived(recordedData?.attempts_count ?? initialAttemptsCount);

	let playingReference = $state(false);
	let referenceAudioEl: HTMLAudioElement | null = null;
	let speechPlayer: JapaneseSpeechPlayer | undefined;
	let activeSession: ActiveRecordingSession | null = null;
	let localAssessor: BrowserPronunciationAssessor | null = null;

	function getAssessor(): BrowserPronunciationAssessor {
		if (providedAssessor) return providedAssessor;
		if (!localAssessor) {
			localAssessor = new BrowserPronunciationAssessor({
				issueToken: () => repository.issueAssessmentToken()
			});
		}
		return localAssessor;
	}

	function stopReferencePlayback() {
		speechPlayer?.stop();
		if (referenceAudioEl) {
			referenceAudioEl.pause();
			referenceAudioEl.currentTime = 0;
		}
		playingReference = false;
	}

	async function togglePlayReference() {
		errorMessage = '';
		if (playingReference) {
			stopReferencePlayback();
			return;
		}

		if (audioUrl) {
			try {
				if (!referenceAudioEl || referenceAudioEl.src !== audioUrl) {
					referenceAudioEl = new Audio(audioUrl);
					referenceAudioEl.onended = () => {
						playingReference = false;
					};
					referenceAudioEl.onerror = () => {
						playingReference = false;
						errorMessage = 'Gagal memutar audio asli.';
					};
				}
				playingReference = true;
				await referenceAudioEl.play();
			} catch {
				playingReference = false;
				errorMessage = 'Audio asli tidak dapat diputar oleh browser.';
			}
			return;
		}

		if (!speechPlayer) return;
		playingReference = true;
		const outcome = await speechPlayer.play(referenceText.trim());
		if (outcome === 'blocked') {
			playingReference = false;
			errorMessage = 'Pemutaran audio diblokir browser. Coba klik tombol dengar lagi.';
		}
	}

	async function startRecording() {
		if (phase === 'starting' || phase === 'recording' || phase === 'evaluating') return;
		stopReferencePlayback();
		errorMessage = '';
		phase = 'starting';

		const assessor = getAssessor();
		if (assessment?.recordingUrl) {
			assessor.revokeUrl(assessment.recordingUrl);
		}
		assessment = null;

		try {
			const session = await assessor.startSession(referenceText, {
				onCountdown: (remaining, total) => {
					countdownSeconds = remaining;
					maxSeconds = total;
				},
				onAutoStop: () => {
					if (phase === 'recording') {
						void finishRecording();
					}
				}
			});
			activeSession = session;
			maxSeconds = session.maxDurationSeconds;
			countdownSeconds = session.maxDurationSeconds;
			phase = 'recording';
		} catch (cause) {
			phase = 'idle';
			if (cause instanceof PronunciationAssessorError) {
				errorMessage = cause.message;
			} else if (cause instanceof Error) {
				errorMessage = cause.message;
			} else {
				errorMessage = 'Gagal memulai perekaman mikrofon.';
			}
		}
	}

	async function finishRecording() {
		if (!activeSession || phase === 'evaluating') return;
		const session = activeSession;
		activeSession = null;
		phase = 'evaluating';
		errorMessage = '';

		try {
			const output = await session.stopAndEvaluate();
			assessment = output;

			const saved = await repository.recordResult({
				result_id: crypto.randomUUID(),
				source_type: sourceType,
				item_key: itemKey,
				...(level ? { level } : {}),
				reference_text: output.referenceText,
				duration_ms: output.durationMs,
				overall_score: output.overallScore,
				accuracy_score: output.accuracyScore,
				fluency_score: output.fluencyScore,
				completeness_score: output.completenessScore
			});

			recordedData = saved;
			phase = 'done';
			onResultRecorded?.(saved);

			if (saved.xp_awarded > 0) {
				showXpToast(saved, `Latihan pelafalan (${SPEAKING_SOURCE_LABELS[sourceType]})`);
			}
		} catch (cause) {
			phase = assessment ? 'done' : 'idle';
			if (cause instanceof SpeakingApiError || cause instanceof PronunciationAssessorError) {
				errorMessage = cause.message;
			} else if (cause instanceof Error) {
				errorMessage = cause.message;
			} else {
				errorMessage = 'Gagal menilai pelafalan. Silakan coba lagi.';
			}
		}
	}

	function cancelRecording() {
		activeSession?.cancel();
		activeSession = null;
		phase = assessment ? 'done' : 'idle';
	}

	onMount(() => {
		speechPlayer = new JapaneseSpeechPlayer({
			onStateChange: (playbackState) => {
				if (playbackState !== 'loading' && playbackState !== 'playing') {
					playingReference = false;
				}
			},
			onError: (message) => {
				playingReference = false;
				errorMessage = message;
			}
		});

		return () => {
			stopReferencePlayback();
			speechPlayer?.destroy();
			activeSession?.cancel();
			if (assessment?.recordingUrl) {
				getAssessor().revokeUrl(assessment.recordingUrl);
			}
			localAssessor?.destroy();
		};
	});
</script>

<div class="flex flex-col gap-4" data-pronunciation-panel data-item-key={itemKey}>
	<!-- Reference phrase block -->
	<div class="space-y-1.5 rounded-xl border border-border bg-muted/30 p-3.5">
		<div class="flex flex-wrap items-center justify-between gap-2">
			<div class="flex items-center gap-1.5">
				<Badge variant="outline" class="text-[11px]">{SPEAKING_SOURCE_LABELS[sourceType]}</Badge>
				{#if level}
					<Badge variant="secondary" class="text-[11px]">{level}</Badge>
				{/if}
			</div>
			{#if bestScore !== null}
				<span class="inline-flex items-center gap-1 text-xs font-semibold text-amber-700 dark:text-amber-300 tabular-nums">
					<Trophy class="size-3.5" aria-hidden="true" />
					Skor terbaik: {formatSpeakingScore(bestScore)}/100 ({attemptsCount}x)
				</span>
			{/if}
		</div>

		<p class="text-xl leading-relaxed font-bold text-foreground" lang="ja">
			{#if furigana.length > 0}
				{#each furigana as part, idx (idx)}
					{#if part.reading}
						<ruby>{part.text}<rt class="text-[11px] font-medium text-muted-foreground">{part.reading}</rt></ruby>
					{:else}
						{part.text}
					{/if}
				{/each}
			{:else}
				{referenceText}
			{/if}
		</p>

		{#if translationId}
			<p class="text-sm text-muted-foreground">{translationId}</p>
		{/if}
	</div>

	{#if errorMessage}
		<div
			class="flex items-start gap-2 rounded-xl border border-destructive/40 bg-destructive/5 p-3 text-xs text-destructive"
			role="alert"
		>
			<AlertCircle class="mt-0.5 size-4 shrink-0" aria-hidden="true" />
			<span>{errorMessage}</span>
		</div>
	{/if}

	<!-- Controls: Reference audio + Record -->
	<div class="flex flex-wrap items-center gap-2.5">
		<Button
			type="button"
			variant="outline"
			size="sm"
			class="gap-1.5"
			aria-pressed={playingReference}
			data-play-reference-audio
			onclick={() => void togglePlayReference()}
		>
			{#if playingReference}
				<Square class="size-3.5 fill-current" aria-hidden="true" />
				<span>Hentikan Asli</span>
			{:else}
				<Volume2 class="size-4" aria-hidden="true" />
				<span>Dengar Audio Asli</span>
			{/if}
		</Button>

		{#if phase === 'recording'}
			<Button
				type="button"
				variant="destructive"
				size="sm"
				class="gap-1.5"
				data-stop-record-button
				onclick={() => void finishRecording()}
			>
				<Square class="size-3.5 fill-current" aria-hidden="true" />
				<span>Selesai &amp; Nilai ({countdownSeconds}s)</span>
			</Button>
			<Button type="button" variant="ghost" size="sm" onclick={cancelRecording}>Batal</Button>
		{:else if phase === 'starting'}
			<Button type="button" size="sm" disabled class="gap-1.5">
				<Loader2 class="size-4 animate-spin" aria-hidden="true" />
				<span>Menyiapkan Mikrofon...</span>
			</Button>
		{:else if phase === 'evaluating'}
			<Button type="button" size="sm" disabled class="gap-1.5">
				<Loader2 class="size-4 animate-spin" aria-hidden="true" />
				<span>Menilai Pelafalan...</span>
			</Button>
		{:else}
			<Button
				type="button"
				size="sm"
				class="gap-1.5"
				data-start-record-button
				onclick={() => void startRecording()}
			>
				<Mic class="size-4" aria-hidden="true" />
				<span>{assessment ? 'Rekam Ulang' : `Rekam & Nilai (maks. ${maxSeconds}s)`}</span>
			</Button>
		{/if}
	</div>

	{#if phase === 'recording'}
		<div class="space-y-1.5 rounded-xl border border-rose-200 bg-rose-50/70 p-3 dark:border-rose-900 dark:bg-rose-950/30">
			<div class="flex items-center justify-between text-xs font-semibold text-rose-700 dark:text-rose-300">
				<span class="inline-flex items-center gap-1.5">
					<span class="size-2 animate-pulse rounded-full bg-rose-600"></span>
					Merekam suara Anda... Ucapkan kalimat di atas dengan jelas.
				</span>
				<span class="tabular-nums">{countdownSeconds}s tersisa</span>
			</div>
			<Progress value={countdownSeconds} max={maxSeconds} class="h-1.5 bg-rose-200/70" />
		</div>
	{/if}

	<!-- Side-by-side local recording playback + score breakdown -->
	{#if assessment}
		<div class="space-y-4 rounded-xl border border-border bg-card p-4" data-pronunciation-result>
			<div class="flex flex-wrap items-center justify-between gap-2">
				<div class="flex items-center gap-2">
					<Badge variant="outline" class={`px-2.5 py-1 text-sm font-bold tabular-nums ${scoreBadgeTone(assessment.overallScore)}`}>
						Skor {formatSpeakingScore(assessment.overallScore)}/100
					</Badge>
					<span class="text-xs font-medium text-muted-foreground">
						{scoreStatusLabel(assessment.overallScore)}
					</span>
				</div>
				{#if recordedData?.is_new_best}
					<Badge class="gap-1 bg-amber-500 text-white hover:bg-amber-500">
						<Award class="size-3" aria-hidden="true" />
						Rekor Baru!
					</Badge>
				{/if}
			</div>

			<div class="grid gap-3 sm:grid-cols-3">
				<div class="space-y-1 rounded-lg bg-muted/30 p-2.5">
					<div class="flex items-center justify-between text-xs">
						<span class="text-muted-foreground">Akurasi</span>
						<span class="font-bold tabular-nums">{formatSpeakingScore(assessment.accuracyScore)}%</span>
					</div>
					<Progress value={assessment.accuracyScore} max={100} class="h-1.5" />
				</div>
				<div class="space-y-1 rounded-lg bg-muted/30 p-2.5">
					<div class="flex items-center justify-between text-xs">
						<span class="text-muted-foreground">Kelancaran</span>
						<span class="font-bold tabular-nums">{formatSpeakingScore(assessment.fluencyScore)}%</span>
					</div>
					<Progress value={assessment.fluencyScore} max={100} class="h-1.5" />
				</div>
				<div class="space-y-1 rounded-lg bg-muted/30 p-2.5">
					<div class="flex items-center justify-between text-xs">
						<span class="text-muted-foreground">Kelengkapan</span>
						<span class="font-bold tabular-nums">{formatSpeakingScore(assessment.completenessScore)}%</span>
					</div>
					<Progress value={assessment.completenessScore} max={100} class="h-1.5" />
				</div>
			</div>

			{#if assessment.words.length > 0}
				<div class="space-y-1.5">
					<p class="text-xs font-semibold text-muted-foreground">Skor Per Kata</p>
					<div class="flex flex-wrap gap-1.5" data-pronunciation-words>
						{#each assessment.words as word, wIdx (`${word.word}-${wIdx}`)}
							<span
								class={`inline-flex items-center gap-1.5 rounded-lg border px-2 py-1 text-xs font-medium ${scoreBadgeTone(word.accuracyScore)}`}
								title={wordErrorLabel(word.errorType)}
							>
								<span lang="ja">{word.word}</span>
								<span class="font-mono text-[11px] tabular-nums">{Math.round(word.accuracyScore)}%</span>
							</span>
						{/each}
					</div>
				</div>
			{/if}

			{#if assessment.recordingUrl}
				<div class="space-y-1.5 border-t border-border pt-3">
					<p class="text-xs font-semibold text-muted-foreground">
						Bandingkan Rekaman Anda (tersimpan sementara di browser, tidak diunggah)
					</p>
					<audio
						controls
						src={assessment.recordingUrl}
						class="h-9 w-full"
						data-user-recording-audio
					></audio>
				</div>
			{/if}
		</div>
	{/if}
</div>
