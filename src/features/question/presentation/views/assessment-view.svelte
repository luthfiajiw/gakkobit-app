<script lang="ts">
	import { beforeNavigate, onNavigate } from '$app/navigation';
	import * as Drawer from '$lib/components/ui/drawer';
	import { ListIcon, XIcon } from '@lucide/svelte';
	import type {
		AttemptResult,
		QuestionKind,
		Question,
		StrokeInput,
		SubmitAttemptRequest
	} from '$features/question/domain/entities/question.entity';
	import AssessmentQuestionCard from '../components/assessment-question-card.svelte';
	import AssessmentQuestionNavigator from '../components/assessment-question-navigator.svelte';
	import AssessmentResultCard from '../components/assessment-result-card.svelte';
	import type { PathNode } from '$features/belajar/domain/entities/belajar-path.entity';
	import AssessmentStatusCard from '../components/assessment-status-card.svelte';
	import AssessmentSubmitDialog from '../components/assessment-submit-dialog.svelte';
	import { getAssessmentContext } from '../contexts/assessment-context.svelte';
	import { showXpToast } from '$features/activity/presentation/models/activity-xp-toast.model';
	import {
		abandonQuestionSetAttemptUseCase,
		startQuestionSetAttemptUseCase,
		submitQuestionSetAttemptUseCase
	} from '$dependencies/question.dependency';
	import {
		isMultipleChoiceAnswerLocked,
		isQuestionAnswered
	} from '../models/question-multiple-choice-feedback.model';

	interface Props {
		courseId?: string | null;
		lockedPractice?: PathNode[];
		questionSetId: string;
		expectedKind: QuestionKind;
		backHref: string;
		errorMessage?: string | null;
	}

	let {
		questionSetId,
		expectedKind,
		backHref,
		errorMessage = null,
		courseId,
		lockedPractice = []
	}: Props = $props();

	const assessment = getAssessmentContext();
	let activeIndex = $state(0);
	let answers = $state<Record<string, string | StrokeInput>>({});
	let isSubmitDialogOpen = $state(false);
	let isQuestionDrawerOpen = $state(false);
	let isSubmitting = $state(false);
	let submitError = $state<string | null>(null);
	let submitResult = $state<AttemptResult | null>(null);
	let isRecoveringAttempt = $state(false);
	let recoveryError = $state<string | null>(null);
	let attemptedRecoveryFor = $state<string | null>(null);
	let abandonRequest: Promise<void> | null = null;

	const attempt = $derived(
		assessment.attemptResponse?.data.question_set.id === questionSetId &&
			assessment.attemptResponse.data.question_set.kind === expectedKind
			? assessment.attemptResponse.data
			: null
	);
	const effectiveErrorMessage = $derived(errorMessage ?? recoveryError);
	const questionSet = $derived(attempt?.question_set ?? null);
	const questions = $derived(
		[...(attempt?.questions ?? [])].sort((a, b) => a.order_index - b.order_index)
	);
	const activeQuestion = $derived(questions[activeIndex]);
	const assessmentLabel = $derived(
		(questionSet?.kind ?? expectedKind) === 'final_exam' ? 'Tes' : 'Latihan'
	);
	const immediateFeedback = $derived((questionSet?.kind ?? expectedKind) === 'practice');

	function isAnswered(question: Question): boolean {
		return isQuestionAnswered(question, answers[question.id]);
	}
	const answeredCount = $derived(questions.filter(isAnswered).length);
	const unansweredCount = $derived(questions.length - answeredCount);
	const firstIncompleteIndex = $derived(questions.findIndex((question) => !isAnswered(question)));
	const maxAccessibleIndex = $derived(
		questionSet?.skill === 'writing' && firstIncompleteIndex !== -1
			? firstIncompleteIndex
			: questions.length - 1
	);

	async function recoverAttempt(): Promise<void> {
		if (isRecoveringAttempt || errorMessage) return;
		isRecoveringAttempt = true;
		recoveryError = null;
		try {
			const response = await startQuestionSetAttemptUseCase.exec(questionSetId);
			if (response.data.question_set.kind !== expectedKind) {
				recoveryError = 'Jenis set soal tidak sesuai dengan halaman ini.';
				return;
			}
			assessment.setAttemptResponse(response);
			activeIndex = 0;
			answers = {};
			submitResult = null;
			submitError = null;
			abandonRequest = null;
		} catch (cause) {
			recoveryError =
				cause instanceof Error ? cause.message : 'Gagal memuat ulang sesi pengerjaan soal.';
		} finally {
			isRecoveringAttempt = false;
		}
	}

	$effect(() => {
		if (abandonRequest || submitResult || attempt || errorMessage || isRecoveringAttempt) return;
		if (attemptedRecoveryFor === questionSetId) return;
		attemptedRecoveryFor = questionSetId;
		void recoverAttempt();
	});

	function abandonPracticeAttempt(): Promise<void> | undefined {
		if (submitResult || !attempt || attempt.status !== 'in_progress') {
			return;
		}

		if (abandonRequest) return abandonRequest;

		abandonRequest = abandonQuestionSetAttemptUseCase
			.exec(questionSetId, attempt.id, { keepalive: true })
			.then(() => {
				assessment.clearAttemptResponse();
			})
			.catch(() => {
				// Navigasi tetap dilanjutkan jika request abandon gagal.
			});

		return abandonRequest;
	}

	beforeNavigate(({ willUnload }) => {
		if (willUnload) void abandonPracticeAttempt();
	});

	onNavigate(() => abandonPracticeAttempt());

	function setAnswer(value: string): void {
		if (isSubmitting || submitResult || !activeQuestion) return;
		if (isMultipleChoiceAnswerLocked(activeQuestion, answers[activeQuestion.id], immediateFeedback))
			return;
		answers[activeQuestion.id] = value;
	}

	function setStrokeAnswer(value: StrokeInput): void {
		if (!isSubmitting && !submitResult && activeQuestion) answers[activeQuestion.id] = value;
	}

	function goToQuestion(index: number): void {
		if (
			isSubmitting ||
			submitResult ||
			index < 0 ||
			index >= questions.length ||
			index > maxAccessibleIndex
		)
			return;
		activeIndex = index;
	}

	function selectQuestionFromDrawer(index: number): void {
		goToQuestion(index);
		isQuestionDrawerOpen = false;
	}

	function goNext(): void {
		if (isSubmitting || submitResult) return;
		if (activeQuestion?.question_type === 'stroke_writing' && !isAnswered(activeQuestion)) return;
		if (
			activeIndex === questions.length - 1 &&
			questionSet?.skill === 'writing' &&
			unansweredCount > 0
		)
			return;
		if (activeIndex < questions.length - 1) {
			activeIndex += 1;
			return;
		}

		submitError = null;
		isSubmitDialogOpen = true;
	}

	function createSubmitRequest(): SubmitAttemptRequest {
		return {
			answers: questions.map((question) => {
				const answer = answers[question.id];

				return {
					question_id: question.id,
					selected_option_id:
						question.question_type === 'multiple_choice' && typeof answer === 'string'
							? answer.trim() || null
							: null,
					stroke_input:
						question.question_type === 'stroke_writing' && Array.isArray(answer) ? answer : null
				};
			})
		};
	}

	async function handleSubmit(): Promise<void> {
		if (isSubmitting || submitResult) return;
		if (!attempt) {
			submitError = 'Data pengerjaan tidak lengkap. Kembali ke materi dan mulai ulang.';
			return;
		}

		isSubmitting = true;
		submitError = null;

		try {
			const response = await submitQuestionSetAttemptUseCase.exec(
				questionSetId,
				attempt.id,
				createSubmitRequest()
			);

			if (!response.success || !('data' in response)) {
				throw new Error(response.message);
			}

			submitResult = response.data;
			isSubmitDialogOpen = false;
			const toastLabel =
				response.data.lesson_status === 'completed' ? 'Materi selesai' : assessmentLabel;
			showXpToast(response.data.activity, toastLabel);
		} catch (error) {
			submitError = error instanceof Error ? error.message : 'Gagal mengirim jawaban.';
		} finally {
			isSubmitting = false;
		}
	}
</script>

<svelte:head>
	<title>{questionSet?.title || 'Assessment'} - Gakkobit</title>
</svelte:head>

<main
	class="mx-auto flex h-full max-w-screen-xl flex-col overflow-y-auto px-4 pt-5 pb-28 xl:overflow-hidden xl:pb-5"
>
	{#if isRecoveringAttempt}
		<AssessmentStatusCard variant="loading" {backHref} {isSubmitting} />
	{:else if effectiveErrorMessage || !attempt || !questionSet}
		<AssessmentStatusCard
			variant="error"
			{backHref}
			errorMessage={effectiveErrorMessage}
			{isSubmitting}
			onRetry={!errorMessage ? recoverAttempt : undefined}
		/>
	{:else if questions.length === 0}
		<AssessmentStatusCard variant="empty" {backHref} {isSubmitting} />
	{:else}
		<div
			class="grid min-h-0 flex-1 content-start items-start gap-5 xl:grid-cols-[minmax(0,1fr)_350px]"
		>
			{#if submitResult}
				<AssessmentResultCard
					result={submitResult}
					{assessmentLabel}
					{backHref}
					{courseId}
					{lockedPractice}
				/>
			{:else if activeQuestion}
				{#key activeQuestion.id}
					<div class="pb-24">
						<AssessmentQuestionCard
							question={activeQuestion}
							questionNumber={activeIndex + 1}
							totalQuestions={questions.length}
							answer={typeof answers[activeQuestion.id] === 'string'
								? (answers[activeQuestion.id] as string)
								: ''}
							strokeAnswer={Array.isArray(answers[activeQuestion.id])
								? (answers[activeQuestion.id] as StrokeInput)
								: []}
							disabled={isSubmitting}
							{immediateFeedback}
							onAnswerChange={setAnswer}
							onStrokeChange={setStrokeAnswer}
							onPrevious={() => goToQuestion(activeIndex - 1)}
							onNext={goNext}
						/>
					</div>
				{/key}
			{/if}

			<div class="hidden xl:block">
				<AssessmentQuestionNavigator
					{questions}
					{answers}
					{activeIndex}
					{maxAccessibleIndex}
					{immediateFeedback}
					disabled={isSubmitting || Boolean(submitResult)}
					onQuestionSelect={goToQuestion}
				/>
			</div>
		</div>

		{#if !submitResult}
			<Drawer.Root
				bind:open={isQuestionDrawerOpen}
				direction="bottom"
				shouldScaleBackground={false}
			>
				<Drawer.Trigger
					class="fixed inset-x-4 bottom-[calc(1rem+env(safe-area-inset-bottom))] z-40 mx-auto flex h-14 max-w-md items-center justify-between rounded-full bg-primary px-5 text-sm font-bold text-primary-foreground shadow-lg shadow-dusk-900/20 xl:hidden"
				>
					<span class="flex items-center gap-2"><ListIcon class="size-5" /> Nomor soal</span>
					<span>Soal {activeIndex + 1} / {questions.length}</span>
				</Drawer.Trigger>
				<Drawer.Content
					class="overflow-hidden rounded-t-2xl border-border bg-background p-0 data-[vaul-drawer-direction=bottom]:max-h-[85svh] xl:hidden"
				>
					<Drawer.Header class="sr-only">
						<Drawer.Title>Daftar nomor soal</Drawer.Title>
						<Drawer.Description>
							Pilih nomor soal untuk berpindah ke soal tersebut.
						</Drawer.Description>
					</Drawer.Header>
					<Drawer.Close
						class="absolute top-2 right-3 z-10 flex size-8 items-center justify-center rounded-full text-dusk-600 hover:bg-dusk-100"
						aria-label="Tutup daftar soal"
					>
						<XIcon class="size-5" />
					</Drawer.Close>
					<div class="min-h-0 overflow-y-auto p-4 pb-[calc(1.5rem+env(safe-area-inset-bottom))]">
						<AssessmentQuestionNavigator
							{questions}
							{answers}
							{activeIndex}
							{maxAccessibleIndex}
							{immediateFeedback}
							disabled={isSubmitting}
							onQuestionSelect={selectQuestionFromDrawer}
						/>
					</div>
				</Drawer.Content>
			</Drawer.Root>
		{/if}
	{/if}
</main>

<AssessmentSubmitDialog
	bind:open={isSubmitDialogOpen}
	{unansweredCount}
	{submitError}
	{isSubmitting}
	onSubmit={handleSubmit}
/>
