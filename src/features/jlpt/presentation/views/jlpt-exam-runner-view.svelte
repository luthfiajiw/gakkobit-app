<script lang="ts">
	import BackLink from '$lib/components/back-link.svelte';
	import { resolve } from '$app/paths';
	import DOMPurify from 'isomorphic-dompurify';
	import { toast } from 'svelte-sonner';
	import { Badge } from '$lib/components/ui/badge/index.js';
	import { Button } from '$lib/components/ui/button/index.js';
	import * as Card from '$lib/components/ui/card/index.js';
	import { showXpToast } from '$features/activity/presentation/models/activity-xp-toast.model';
	import {
	getJlptAttemptDetailUseCase,
	saveJlptSessionAnswersUseCase,
	startJlptSessionUseCase,
	submitJlptSessionUseCase
} from '$dependencies/jlpt.dependency';
	import {
		getMondaiMeta,
		type JlptActiveQuestion,
		type JlptActiveSessionData,
		type JlptAttemptDetailData,
		type JlptAttemptState,
		type JlptStudentStimulusGroup
	} from '../../domain/entities/jlpt.entity';
	import {
		buildAnswerInputs,
		computeRemainingSeconds,
		computeServerClockOffsetMs,
		countAnsweredQuestions,
		formatCountdownClock,
		formatResumeWindowRemaining,
		getNextPendingSession,
		getTimerUrgency,
		hasCompletedAnySession
	} from '../models/jlpt-exam.model';
	import JlptChoukaiStrictPlayer from '../components/jlpt-choukai-strict-player.svelte';
	import JlptNarabekaeDisplay from '../components/jlpt-narabekae-display.svelte';
	import JlptStimulusPanel from '../components/jlpt-stimulus-panel.svelte';
	import {
		ArrowLeft,
		ArrowRight,
		CircleCheck as CheckCircle2,
		Clock,
		Coffee,
		Headphones,
		Lock,
		Play,
		Send,
		ShieldExclamationPoint as ShieldAlert
	} from '@lucide/svelte';

	interface Props {
		initialAttempt: JlptAttemptState;
		initialActiveSession: JlptActiveSessionData | null;
		onAttemptFinalized: (detail: JlptAttemptDetailData) => void;
	}

	let { initialAttempt, initialActiveSession, onAttemptFinalized }: Props = $props();

	let attemptOverride = $state<JlptAttemptState | null>(null);
	const attempt = $derived(attemptOverride ?? initialAttempt);
	let activeSession = $state<JlptActiveSessionData | null>(null);
	let serverOffsetMs = $state(0);
	let remainingSeconds = $state(0);

	let selections = $state<Record<string, number>>({});
	let currentQuestionIndex = $state(0);
	let startingSession = $state(false);
	let submittingSession = $state(false);
	let savingIndicator = $state<'idle' | 'saving' | 'saved'>('idle');
	let confirmSubmitOpen = $state(false);
	let autoSubmitTriggered = $state(false);

	function hydrateSessionState(session: JlptActiveSessionData) {
		activeSession = session;
		serverOffsetMs = computeServerClockOffsetMs(session.server_now);
		remainingSeconds = computeRemainingSeconds(session.expires_at, serverOffsetMs);
		autoSubmitTriggered = false;
		currentQuestionIndex = 0;
		const nextSelections: Record<string, number> = {};
		for (const q of session.questions) {
			if (typeof q.selected_index === 'number') {
				nextSelections[q.question_id] = q.selected_index;
			}
		}
		selections = nextSelections;
	}

	// Hydrate initial state from props once per attempt
	let hydratedAttemptId = $state<string | null>(null);
	$effect(() => {
		if (hydratedAttemptId === initialAttempt.attempt_id) return;
		hydratedAttemptId = initialAttempt.attempt_id;
		attemptOverride = null;
		serverOffsetMs = computeServerClockOffsetMs(
			initialActiveSession?.server_now ?? initialAttempt.server_now
		);
		if (initialActiveSession) {
			hydrateSessionState(initialActiveSession);
		} else {
			activeSession = null;
			remainingSeconds = 0;
		}
	});

	// Server-synchronized countdown timer
	$effect(() => {
		const session = activeSession;
		if (!session || session.status !== 'in_progress') return;

		const tick = () => {
			const rem = computeRemainingSeconds(session.expires_at, serverOffsetMs);
			remainingSeconds = rem;
			if (rem <= 0 && !autoSubmitTriggered && !submittingSession) {
				autoSubmitTriggered = true;
				toast.warning('Waktu sesi telah habis. Jawaban dikumpulkan otomatis.');
				void handleSubmitSession(true);
			}
		};

		tick();
		const interval = setInterval(tick, 1000);
		return () => clearInterval(interval);
	});

	const nextPendingSession = $derived(getNextPendingSession(attempt));
	const isInterSessionBreak = $derived(!activeSession && hasCompletedAnySession(attempt));
	const questions = $derived(
		activeSession ? [...activeSession.questions].sort((a, b) => a.order_index - b.order_index) : []
	);
	const currentQuestion = $derived<JlptActiveQuestion | null>(
		questions[currentQuestionIndex] ?? null
	);
	const stimulusMap = $derived(
		new Map<string, JlptStudentStimulusGroup>(
			(activeSession?.stimulus_groups ?? []).map((sg) => [sg.id, sg])
		)
	);
	const currentStimulus = $derived(
		currentQuestion?.stimulus_group_id
			? (stimulusMap.get(currentQuestion.stimulus_group_id) ?? null)
			: null
	);
	const answeredCount = $derived(countAnsweredQuestions(questions, selections));
	const timerUrgency = $derived(getTimerUrgency(remainingSeconds));

	const currentChoukaiUrls = $derived.by(() => {
		if (!activeSession?.is_choukai || !currentQuestion) return [] as string[];
		const urls: string[] = [];
		if (currentStimulus?.audio_url) urls.push(currentStimulus.audio_url);
		if (currentQuestion.audio_url && !urls.includes(currentQuestion.audio_url)) {
			urls.push(currentQuestion.audio_url);
		}
		// Sokuji outou option audio tracks play in sequence after the prompt
		for (const opt of currentQuestion.options) {
			if (opt.audio_url) urls.push(opt.audio_url);
		}
		return urls;
	});

	async function handleStartSession(sessionAttemptId: string) {
		startingSession = true;
		try {
			const session = await startJlptSessionUseCase.exec(attempt.attempt_id, sessionAttemptId);
			hydrateSessionState(session);
		} catch (cause) {
			toast.error(cause instanceof Error ? cause.message : 'Gagal memulai sesi.');
		} finally {
			startingSession = false;
		}
	}

	async function handleSelectOption(questionId: string, optionIndex: number) {
		if (!activeSession || submittingSession) return;
		selections = { ...selections, [questionId]: optionIndex };
		savingIndicator = 'saving';
		try {
			const res = await saveJlptSessionAnswersUseCase.exec(
				attempt.attempt_id,
				activeSession.session_attempt_id,
				[{ question_id: questionId, selected_index: optionIndex }]
			);
			serverOffsetMs = computeServerClockOffsetMs(res.server_now);
			savingIndicator = 'saved';
		} catch {
			savingIndicator = 'idle';
		}
	}

	async function handleSubmitSession(isAuto = false) {
		if (!activeSession || submittingSession) return;
		submittingSession = true;
		confirmSubmitOpen = false;
		try {
			const answers = buildAnswerInputs(questions, selections);
			const res = await submitJlptSessionUseCase.exec(
				attempt.attempt_id,
				activeSession.session_attempt_id,
				answers
			);
			attemptOverride = res.attempt;
			serverOffsetMs = computeServerClockOffsetMs(res.attempt.server_now);
			activeSession = null;

			if (res.xp_awarded && res.xp_awarded > 0) {
				showXpToast(
					{
						xp_awarded: res.xp_awarded,
						today_xp: res.today_xp ?? res.xp_awarded,
						daily_xp_goal: res.daily_xp_goal ?? 50,
						current_streak: res.current_streak ?? 1
					},
					'Simulasi JLPT selesai'
				);
			}

			if (res.attempt_completed) {
				const fullDetail = await getJlptAttemptDetailUseCase.exec(attempt.attempt_id);
				onAttemptFinalized(fullDetail);
				return;
			}

			if (!isAuto) {
				toast.success(
					'Sesi berhasil dikumpulkan. Anda boleh beristirahat sebelum sesi berikutnya.'
				);
			}
		} catch (cause) {
			toast.error(cause instanceof Error ? cause.message : 'Gagal mengumpulkan sesi.');
		} finally {
			submittingSession = false;
		}
	}

	function handleChoukaiAutoAdvance() {
		if (!activeSession?.is_choukai) return;
		if (currentQuestionIndex + 1 < questions.length) {
			currentQuestionIndex += 1;
		} else if (!submittingSession) {
			toast.info('Seluruh soal Choukai telah selesai diputar. Mengumpulkan sesi...');
			void handleSubmitSession(true);
		}
	}

	function sanitizePromptHtml(html: string): string {
		return DOMPurify.sanitize(html);
	}
</script>

<div class="mx-auto flex max-w-5xl flex-col gap-6 px-4 py-6 sm:px-6 lg:px-8">
	{#if !activeSession}
		<!-- Pre-session Briefing OR Inter-session Break Screen -->
		<Card.Root>
			<Card.Header class="space-y-2 border-b border-border/60 bg-muted/20">
				<div class="flex flex-wrap items-center justify-between gap-2">
					<div class="flex items-center gap-2">
						<Badge variant="outline" class="font-bold">JLPT {attempt.level}</Badge>
						<Badge variant="secondary">
							{attempt.is_first_attempt
								? 'Attempt Pertama'
								: `Pengulangan #${attempt.attempt_number}`}
						</Badge>
					</div>
					<span class="text-xs text-muted-foreground">
						Batas lanjut 24 jam:
						<strong>{formatResumeWindowRemaining(attempt.resume_until, serverOffsetMs)}</strong>
					</span>
				</div>
				<h1 class="text-xl font-bold text-foreground sm:text-2xl">{attempt.package_title}</h1>
			</Card.Header>

			<Card.Content class="space-y-6 pt-6">
				{#if isInterSessionBreak}
					<div
						class="flex items-start gap-3 rounded-xl border border-emerald-300 bg-emerald-50/60 p-4 dark:border-emerald-800 dark:bg-emerald-950/20"
						data-jlpt-break-screen
					>
						<Coffee class="mt-0.5 size-5 shrink-0 text-emerald-700 dark:text-emerald-300" />
						<div class="space-y-1">
							<p class="text-sm font-bold text-foreground">Waktu Rehat Antar-Sesi</p>
							<p class="text-xs text-muted-foreground">
								Sesi sebelumnya telah terkunci dan tidak dapat dibuka kembali. Anda dapat
								beristirahat sejenak atau keluar halaman dan melanjutkan simulasi ini dalam batas 24
								jam.
							</p>
						</div>
					</div>
				{/if}

				<!-- Session Progress List -->
				<div class="space-y-2.5">
					<h2 class="text-sm font-semibold text-foreground">Urutan Sesi Berwaktu</h2>
					<div class="space-y-2">
						{#each attempt.sessions as sess, idx (sess.session_attempt_id)}
							{@const isNext = nextPendingSession?.session_attempt_id === sess.session_attempt_id}
							{@const isDone = sess.status === 'submitted' || sess.status === 'expired'}
							<div
								class="flex flex-wrap items-center justify-between gap-3 rounded-xl border p-4 {isNext
									? 'border-primary bg-primary/5'
									: 'border-border bg-card'}"
							>
								<div class="space-y-0.5">
									<div class="flex items-center gap-2">
										<span class="text-xs font-semibold text-muted-foreground">Sesi {idx + 1}</span>
										<span class="text-sm font-bold text-foreground">{sess.title}</span>
									</div>
									<p class="text-xs text-muted-foreground">
										{sess.question_count} soal · {sess.duration_minutes} menit
									</p>
								</div>

								<div>
									{#if isDone}
										<Badge variant="secondary" class="gap-1">
											<Lock class="size-3" />
											{sess.status === 'expired' ? 'Waktu Habis (Terkunci)' : 'Selesai (Terkunci)'}
										</Badge>
									{:else if isNext}
										<Badge class="gap-1">Siap Dimulai</Badge>
									{:else}
										<Badge variant="outline">Menunggu Sesi Sebelumnya</Badge>
									{/if}
								</div>
							</div>
						{/each}
					</div>
				</div>

				{#if nextPendingSession}
					<div
						class="space-y-3 rounded-xl border border-amber-300/80 bg-amber-50/40 p-4 dark:border-amber-800 dark:bg-amber-950/20"
						data-jlpt-briefing
					>
						<div class="flex items-center gap-2 text-sm font-bold text-foreground">
							<ShieldAlert class="size-4 text-amber-600" />
							Briefing Sesi: {nextPendingSession.title}
						</div>
						<ul class="list-disc space-y-1 pl-5 text-xs text-muted-foreground">
							<li>
								Durasi sesi: <strong>{nextPendingSession.duration_minutes} menit</strong>
								({nextPendingSession.question_count} soal).
							</li>
							<li>
								Timer dimulai dari server segera setelah Anda menekan tombol <strong>
									Mulai Sesi
								</strong>
								dan tidak dapat dijeda.
							</li>
							<li>Sesi otomatis terkumpul saat waktu habis dan tidak bisa diulang kembali.</li>
							{#if nextPendingSession.session_code === 'choukai'}
								<li class="font-medium text-amber-900 dark:text-amber-200">
									Sesi Choukai: pastikan volume audio aktif. Setiap audio diputar <strong>
										1 kali
									</strong>
									otomatis tanpa jeda/ulang dengan jeda jawab otomatis.
								</li>
							{/if}
						</ul>
					</div>

					<div class="flex flex-wrap items-center justify-between gap-3 pt-2">
						<BackLink
							href={resolve('/jlpt')}
							label={isInterSessionBreak ? 'Istirahat Dulu (Kembali)' : 'Kembali ke Katalog'}
						/>
						<Button
							disabled={startingSession}
							onclick={() => void handleStartSession(nextPendingSession.session_attempt_id)}
							class="gap-1.5"
						>
							{#if nextPendingSession.session_code === 'choukai'}
								<Headphones class="size-4" />
							{:else}
								<Play class="size-4" />
							{/if}
							{startingSession
								? 'Memulai Sesi...'
								: nextPendingSession.status === 'in_progress'
									? `Lanjutkan ${nextPendingSession.title}`
									: `Mulai ${nextPendingSession.title}`}
						</Button>
					</div>
				{/if}
			</Card.Content>
		</Card.Root>
	{:else}
		<!-- Active Timed Session Runner -->
		<header
			class="sticky top-2 z-20 flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-border bg-card/95 px-4 py-3 shadow-sm backdrop-blur"
		>
			<div class="min-w-0 space-y-0.5">
				<div class="flex items-center gap-2">
					<Badge variant="outline" class="font-bold">JLPT {attempt.level}</Badge>
					<span class="truncate text-sm font-bold text-foreground">{activeSession.title}</span>
				</div>
				<p class="text-xs text-muted-foreground">
					Terjawab {answeredCount}/{questions.length} soal
					{#if savingIndicator === 'saving'}
						· Menyimpan...
					{:else if savingIndicator === 'saved'}
						· Tersimpan otomatis
					{/if}
				</p>
			</div>

			<div class="flex items-center gap-3">
				<div
					class="inline-flex items-center gap-1.5 rounded-xl border px-3 py-1.5 font-mono text-sm font-bold tabular-nums {timerUrgency ===
					'critical'
						? 'animate-pulse border-destructive bg-destructive/10 text-destructive'
						: timerUrgency === 'warning'
							? 'border-amber-400 bg-amber-50 text-amber-800 dark:border-amber-700 dark:bg-amber-950/40 dark:text-amber-300'
							: 'border-border bg-muted/40 text-foreground'}"
					data-jlpt-timer
					aria-live="polite"
				>
					<Clock class="size-4" aria-hidden="true" />
					{formatCountdownClock(remainingSeconds)}
				</div>

				<Button
					type="button"
					size="sm"
					variant="default"
					disabled={submittingSession}
					onclick={() => (confirmSubmitOpen = true)}
					class="gap-1.5"
				>
					<Send class="size-3.5" />
					Kumpulkan Sesi
				</Button>
			</div>
		</header>

		{#if confirmSubmitOpen}
			<Card.Root class="border-amber-300 bg-amber-50/40 dark:border-amber-800 dark:bg-amber-950/20">
				<Card.Content class="flex flex-wrap items-center justify-between gap-4 py-4">
					<div class="space-y-1">
						<p class="text-sm font-bold text-foreground">Kumpulkan sesi {activeSession.title}?</p>
						<p class="text-xs text-muted-foreground">
							Anda telah menjawab <strong>{answeredCount}</strong>
							dari
							<strong>{questions.length}</strong>
							soal. Setelah dikumpulkan, sesi ini terkunci dan tidak dapat dibuka kembali.
						</p>
					</div>
					<div class="flex items-center gap-2">
						<Button size="sm" variant="outline" onclick={() => (confirmSubmitOpen = false)}>
							Batal
						</Button>
						<Button
							size="sm"
							disabled={submittingSession}
							onclick={() => void handleSubmitSession(false)}
						>
							{submittingSession ? 'Mengumpulkan...' : 'Ya, Kumpulkan Sekarang'}
						</Button>
					</div>
				</Card.Content>
			</Card.Root>
		{/if}

		{#if currentQuestion}
			{@const mondai = getMondaiMeta(currentQuestion.mondai_type)}
			<div class="grid grid-cols-1 gap-6 lg:grid-cols-12">
				<!-- Main Question Panel -->
				<div class="space-y-4 {activeSession.is_choukai ? 'lg:col-span-12' : 'lg:col-span-8'}">
					{#if activeSession.is_choukai}
						<JlptChoukaiStrictPlayer
							questionKey={currentQuestion.question_id}
							audioUrls={currentChoukaiUrls}
							pauseSeconds={currentQuestion.audio_pause_sec}
							isLastQuestion={currentQuestionIndex === questions.length - 1}
							onAutoAdvance={handleChoukaiAutoAdvance}
						/>
					{/if}

					{#if currentStimulus && !activeSession.is_choukai}
						<JlptStimulusPanel stimulus={currentStimulus} />
					{/if}

					<Card.Root>
						<Card.Header class="border-b border-border/60 pb-3">
							<div class="flex flex-wrap items-center justify-between gap-2">
								<div class="flex flex-wrap items-center gap-2">
									<Badge variant="default">
										Soal {currentQuestionIndex + 1} / {questions.length}
									</Badge>
									<Badge variant="secondary">{mondai.label}</Badge>
								</div>
								<span class="text-xs text-muted-foreground">{mondai.japaneseLabel}</span>
							</div>
						</Card.Header>

						<Card.Content class="space-y-5 pt-5">
							{#if currentQuestion.image_url}
								<div class="overflow-hidden rounded-xl border border-border bg-muted/20 p-2">
									<img
										src={currentQuestion.image_url}
										alt="Gambar soal"
										class="mx-auto max-h-72 object-contain"
									/>
								</div>
							{/if}

							{#if currentQuestion.prompt_html}
								<div
									class="prose prose-base dark:prose-invert max-w-none leading-relaxed text-foreground"
								>
									<!-- eslint-disable-next-line svelte/no-at-html-tags -->
									{@html sanitizePromptHtml(currentQuestion.prompt_html)}
								</div>
							{:else}
								<p class="text-base leading-relaxed font-medium text-foreground">
									{currentQuestion.prompt_text}
								</p>
							{/if}

							{#if currentQuestion.narabekae_slots}
								<JlptNarabekaeDisplay slots={currentQuestion.narabekae_slots} />
							{/if}

							<!-- Options -->
							<div class="space-y-2.5" role="radiogroup" aria-label="Pilihan jawaban">
								{#each currentQuestion.options as opt (opt.index)}
									{@const selected = selections[currentQuestion.question_id] === opt.index}
									<button
										type="button"
										role="radio"
										aria-checked={selected}
										onclick={() => void handleSelectOption(currentQuestion.question_id, opt.index)}
										class="flex w-full items-start gap-3 rounded-xl border-2 p-3.5 text-left transition-colors {selected
											? 'border-primary bg-primary/5'
											: 'border-border bg-card hover:border-primary/40 hover:bg-muted/30'}"
									>
										<span
											class="mt-0.5 inline-flex size-6 shrink-0 items-center justify-center rounded-full border text-xs font-bold {selected
												? 'border-primary bg-primary text-primary-foreground'
												: 'border-border bg-background text-muted-foreground'}"
										>
											{opt.index + 1}
										</span>
										<div class="min-w-0 flex-1 space-y-2">
											{#if opt.label}
												<span class="block text-sm font-medium text-foreground">{opt.label}</span>
											{/if}
											{#if opt.image_url}
												<img
													src={opt.image_url}
													alt={`Opsi ${opt.index + 1}`}
													class="max-h-36 rounded-lg border border-border object-contain"
												/>
											{/if}
										</div>
									</button>
								{/each}
							</div>

							{#if !activeSession.is_choukai}
								<div class="flex items-center justify-between border-t border-border/60 pt-4">
									<Button
										type="button"
										variant="outline"
										disabled={currentQuestionIndex === 0}
										onclick={() => (currentQuestionIndex -= 1)}
									>
										<ArrowLeft class="mr-1.5 size-4" />
										Sebelumnya
									</Button>
									{#if currentQuestionIndex < questions.length - 1}
										<Button type="button" onclick={() => (currentQuestionIndex += 1)}>
											Berikutnya
											<ArrowRight class="ml-1.5 size-4" />
										</Button>
									{:else}
										<Button type="button" onclick={() => (confirmSubmitOpen = true)}>
											<CheckCircle2 class="mr-1.5 size-4" />
											Selesai & Kumpulkan
										</Button>
									{/if}
								</div>
							{/if}
						</Card.Content>
					</Card.Root>
				</div>

				<!-- Question Navigator (hidden in strict Choukai mode because flow is linear auto-advance) -->
				{#if !activeSession.is_choukai}
					<aside class="lg:col-span-4">
						<Card.Root class="sticky top-24">
							<Card.Header class="pb-3">
								<Card.Title class="text-sm">Navigasi Soal</Card.Title>
							</Card.Header>
							<Card.Content class="space-y-4">
								<div class="grid grid-cols-5 gap-2">
									{#each questions as q, idx (q.question_id)}
										{@const isCurrent = idx === currentQuestionIndex}
										{@const isAnswered = typeof selections[q.question_id] === 'number'}
										<button
											type="button"
											onclick={() => (currentQuestionIndex = idx)}
											class="flex h-9 items-center justify-center rounded-lg border text-xs font-semibold transition-colors {isCurrent
												? 'border-primary bg-primary text-primary-foreground'
												: isAnswered
													? 'border-emerald-300 bg-emerald-50 text-emerald-800 dark:border-emerald-800 dark:bg-emerald-950/40 dark:text-emerald-300'
													: 'border-border bg-background text-muted-foreground hover:bg-muted'}"
										>
											{idx + 1}
										</button>
									{/each}
								</div>
								<div class="flex flex-wrap items-center gap-3 text-[11px] text-muted-foreground">
									<span class="inline-flex items-center gap-1">
										<span class="size-2.5 rounded-sm bg-emerald-500"></span>
										Terjawab ({answeredCount})
									</span>
									<span class="inline-flex items-center gap-1">
										<span class="size-2.5 rounded-sm border border-border bg-background"></span>
										Belum ({questions.length - answeredCount})
									</span>
								</div>
							</Card.Content>
						</Card.Root>
					</aside>
				{/if}
			</div>
		{/if}
	{/if}
</div>
