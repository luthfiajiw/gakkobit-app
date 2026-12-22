<script lang="ts">
	import { goto } from '$app/navigation';
	import { resolve } from '$app/paths';
	import type { Pathname } from '$app/types';
	import { Button } from '$lib/components/ui/button';
	import type { PathNode } from '$features/belajar/domain/entities/belajar-path.entity';
	import { learningPathRepository } from '$dependencies/belajar.dependency';
	import * as Card from '$lib/components/ui/card';
	import { untrack } from 'svelte';
	import { SvelteURLSearchParams } from 'svelte/reactivity';
	import type { QuestionSet } from '$features/question/domain/entities/question.entity';
	import { getAssessmentContext } from '$features/question/presentation/contexts/assessment-context';
	import { startQuestionSetAttemptUseCase } from '$dependencies/question.dependency';
	import type { Status } from '../../domain/entities/course.entity';
	import type { Lesson, ModuleLesson } from '../../domain/entities/lesson.entity';
	import LessonContent from '../components/lesson-content.svelte';
	import LessonContentSkeleton from '../components/lesson-content-skeleton.svelte';
	import LessonSidebar from '../components/lesson-sidebar.svelte';
	import { getCourseLearningContext } from '../contexts/course-learning-context';
	import { showXpToast } from '$features/activity/presentation/models/activity-xp-toast.model';
	import {
		getLessonDetailUseCase,
		updateLessonProgressUseCase
	} from '$dependencies/course.dependency';

	interface Props {
		practice?: PathNode[];
		courseId: string;
		requestedLessonId?: string | null;
		moduleLessons: ModuleLesson[];
		moduleExams: Record<string, QuestionSet[]>;
		errorMessage?: string | null;
		onLessonOpened?: (lessonId: string) => void;
	}

	let {
		practice = [],
		courseId,
		requestedLessonId = null,
		moduleLessons,
		moduleExams,
		errorMessage = null,
		onLessonOpened
	}: Props = $props();
	let prompt: HTMLDialogElement;
	let offered = $state<PathNode[]>([]);
	let offerError = $state('');
	let openingPractice = $state(false);
	async function practiceChoice(node?: PathNode) {
		if (openingPractice) return;
		openingPractice = true;
		offerError = '';
		try {
			if (!node) {
				// A failed skip must never block advancement through the course.
				void Promise.allSettled(
					offered.map((item) => learningPathRepository.action(item.id, 'skip'))
				);
				prompt.close();
				await handleNextLesson();
			} else {
				await goto(resolve(`/belajar?course=${courseId}&latihan=${node.id}` as Pathname));
			}
		} catch {
			offerError = 'Latihan belum dapat dimuat. Anda tetap bisa melanjutkan kursus.';
		} finally {
			openingPractice = false;
		}
	}
	let handledRequestedLessonId = $state<string | null>(null);
	const courseLearning = getCourseLearningContext();
	const assessment = getAssessmentContext();

	const courseName = $derived(courseLearning.course?.title ?? 'Kursus');

	function findLessonByStatus(status: Status): Lesson | undefined {
		return moduleLessons
			.flatMap(({ lessons }) => lessons)
			.find((lesson) => lesson.status === status);
	}

	function getInitialLessonId(): string {
		if (requestedLessonId && requestedLessonId !== handledRequestedLessonId) {
			const requested = moduleLessons
				.flatMap(({ lessons }) => lessons)
				.find((lesson) => lesson.id === requestedLessonId && lesson.status !== 'locked');
			if (requested) return requested.id;
		}
		const selectedModule = moduleLessons.find(
			({ module }) => module.id === courseLearning.module?.id
		);
		const candidateLessons =
			selectedModule?.lessons ?? moduleLessons.flatMap(({ lessons }) => lessons);
		const lastSelectedLesson = candidateLessons.find(
			(lesson) => lesson.id === courseLearning.lessonId && lesson.status !== 'locked'
		);
		const selectedModuleLesson = courseLearning.preferFirstLesson
			? selectedModule?.lessons.find((lesson) => lesson.status !== 'locked')
			: (selectedModule?.lessons.find((lesson) => lesson.status === 'in_progress') ??
				selectedModule?.lessons.find((lesson) => lesson.status === 'unlocked') ??
				selectedModule?.lessons.find((lesson) => lesson.status !== 'locked'));

		return (
			(
				lastSelectedLesson ??
				selectedModuleLesson ??
				findLessonByStatus('in_progress') ??
				findLessonByStatus('unlocked') ??
				moduleLessons.flatMap(({ lessons }) => lessons).find((lesson) => lesson.status !== 'locked')
			)?.id ?? ''
		);
	}

	const modules = $derived(
		moduleLessons.map(({ module, lessons }, moduleIndex) => ({
			id: module.id,
			title: module.title,
			order: String(moduleIndex + 1),
			completedCount: `${lessons.filter((lesson) => lesson.status === 'completed').length}/${lessons.length}`,
			lessons: lessons.map((lesson, lessonIndex) => ({
				id: lesson.id,
				title: lesson.title,
				order: `${moduleIndex + 1}.${lessonIndex + 1}`,
				status: lesson.status
			}))
		}))
	);

	let isSidebarOpen = $state(true);
	let lessonDetail = $state<Lesson | null>(null);
	let lessonDetailError = $state<string | null>(null);
	let isLessonLoading = $state(true);
	let isNextLessonLoading = $state(false);
	let startingQuestionSetId = $state<string | null>(null);
	let questionSetAttemptError = $state<string | null>(null);
	let lessonRequestId = 0;
	let lastRequestedLessonKey: string | null = null;
	const activeLessonId = $derived(getInitialLessonId());
	const activeLesson = $derived(
		moduleLessons
			.flatMap(({ lessons }) => lessons)
			.find((lesson) => lesson.id === activeLessonId) ?? null
	);
	const activeModuleLesson = $derived(
		moduleLessons.find(({ lessons }) => lessons.some((lesson) => lesson.id === activeLessonId))
	);
	const activeModuleExams = $derived(
		activeModuleLesson ? (moduleExams[activeModuleLesson.module.id] ?? []) : []
	);
	const canStartModuleExam = $derived(
		Boolean(activeModuleLesson?.lessons.length) &&
			activeModuleLesson?.lessons.every((lesson) => lesson.status === 'completed')
	);
	const orderedLessons = $derived(moduleLessons.flatMap(({ lessons }) => lessons));
	const activeLessonIndex = $derived(
		orderedLessons.findIndex((lesson) => lesson.id === activeLessonId)
	);
	const previousLesson = $derived(
		activeLessonIndex > 0 ? orderedLessons[activeLessonIndex - 1] : undefined
	);
	const nextLesson = $derived(
		activeLessonIndex >= 0 && activeLessonIndex < orderedLessons.length - 1
			? orderedLessons[activeLessonIndex + 1]
			: undefined
	);
	const completedLessons = $derived(
		moduleLessons.reduce(
			(total, { lessons }) =>
				total + lessons.filter((lesson) => lesson.status === 'completed').length,
			0
		)
	);
	const totalLessons = $derived(
		moduleLessons.reduce((total, { lessons }) => total + lessons.length, 0)
	);

	function toggleSidebar(): void {
		isSidebarOpen = !isSidebarOpen;
	}

	function handleLessonSelect(lessonId: string): void {
		const lesson = moduleLessons
			.flatMap(({ lessons }) => lessons)
			.find((candidate) => candidate.id === lessonId);
		if (!lesson || lesson.status === 'locked') return;
		handledRequestedLessonId = requestedLessonId;

		const targetModuleLesson = moduleLessons.find(({ lessons }) =>
			lessons.some((candidate) => candidate.id === lessonId)
		);
		if (
			targetModuleLesson &&
			courseLearning.course &&
			courseLearning.module?.id !== targetModuleLesson.module.id
		) {
			courseLearning.select(courseLearning.course, targetModuleLesson.module);
		}

		courseLearning.selectLesson(lessonId);
	}

	async function handleQuestionSetSelect(questionSet: QuestionSet): Promise<void> {
		if (!activeLessonId || startingQuestionSetId) return;

		startingQuestionSetId = questionSet.id;
		questionSetAttemptError = null;

		try {
			const response = await startQuestionSetAttemptUseCase.exec(questionSet.id);

			if (!response.success || !('data' in response)) {
				throw new Error(response.message);
			}

			assessment.setAttemptResponse(response);

			const basePath = response.data.question_set.kind === 'final_exam' ? 'exam' : 'practice';
			const searchParams = new SvelteURLSearchParams(
				basePath === 'exam'
					? { courseId, moduleId: activeModuleLesson?.module.id ?? '' }
					: { courseId, lessonId: activeLessonId, moduleId: activeModuleLesson?.module.id ?? '' }
			);
			const href = `/${basePath}/${encodeURIComponent(questionSet.id)}?${searchParams.toString()}`;

			await goto(resolve(href as Pathname));
		} catch (error) {
			assessment.clearAttemptResponse();
			questionSetAttemptError =
				error instanceof Error ? error.message : 'Gagal memulai pengerjaan soal.';
		} finally {
			startingQuestionSetId = null;
		}
	}

	function updateLessonsStatus(updates: Array<{ lessonId: string; status: Status }>): void {
		const updateMap = new Map(updates.map((u) => [u.lessonId, u.status]));
		moduleLessons = moduleLessons.map((moduleLesson) => {
			const hasUnlockedLesson = moduleLesson.lessons.some(
				(lesson) => updateMap.has(lesson.id) && updateMap.get(lesson.id) !== 'locked'
			);
			return {
				...moduleLesson,
				module:
					hasUnlockedLesson && moduleLesson.module.status === 'locked'
						? { ...moduleLesson.module, status: 'unlocked' }
						: moduleLesson.module,
				lessons: moduleLesson.lessons.map((lesson) => {
					const newStatus = updateMap.get(lesson.id);
					return newStatus ? { ...lesson, status: newStatus } : lesson;
				})
			};
		});
	}

	function updateLessonStatus(lessonId: string, status: Status): void {
		updateLessonsStatus([{ lessonId, status }]);
	}

	function applyModuleStatus(moduleId: string, moduleStatus: Status | undefined): void {
		if (!moduleStatus) return;

		let updatedModule: ModuleLesson['module'] | undefined;
		const next = moduleLessons.map((moduleLesson) => {
			if (moduleLesson.module.id !== moduleId) return moduleLesson;
			updatedModule = { ...moduleLesson.module, status: moduleStatus };
			return { ...moduleLesson, module: updatedModule };
		});
		const moduleIndex = next.findIndex(({ module }) => module.id === moduleId);
		if (moduleIndex < 0) return;

		if (moduleStatus === 'completed') {
			const following = next[moduleIndex + 1];
			if (following && following.module.status === 'locked') {
				next[moduleIndex + 1] = {
					...following,
					module: { ...following.module, status: 'unlocked' },
					lessons: following.lessons.map((lesson, index) =>
						index === 0 && lesson.status === 'locked'
							? { ...lesson, status: 'unlocked' as Status }
							: lesson
					)
				};
			}
		}
		moduleLessons = next;

		if (updatedModule && courseLearning.course && courseLearning.module?.id === moduleId) {
			courseLearning.select(courseLearning.course, updatedModule);
		}
	}

	function moveToLesson(target: Lesson): void {
		if (target.status === 'locked') {
			updateLessonStatus(target.id, 'unlocked');
		}
		handleLessonSelect(target.id);
	}

	const isLastLessonInModule = $derived(
		Boolean(
			activeLesson &&
			activeModuleLesson &&
			activeModuleLesson.lessons[activeModuleLesson.lessons.length - 1]?.id === activeLesson.id
		)
	);
	const hasIncompleteModuleExams = $derived(activeModuleExams.some((exam) => !exam.is_passed));
	const needsLessonCompletionBeforeModuleExam = $derived(
		Boolean(
			isLastLessonInModule &&
			activeModuleExams.length > 0 &&
			activeLesson &&
			activeLesson.status !== 'completed'
		)
	);
	const nextActionTitle = $derived.by((): string | undefined => {
		if (needsLessonCompletionBeforeModuleExam) return 'Selesaikan Materi';
		if (nextLesson) return nextLesson.title;
		if (activeLesson && activeLesson.status !== 'completed') return 'Selesaikan Materi';
		if (activeLesson) return 'Kembali ke Detail Kursus';
		return undefined;
	});
	const nextActionDisabled = $derived.by((): boolean => {
		if (needsLessonCompletionBeforeModuleExam) return false;
		if (nextLesson) {
			return Boolean(
				isLastLessonInModule && activeLesson?.status === 'completed' && hasIncompleteModuleExams
			);
		}
		if (activeLesson && activeLesson.status !== 'completed') return false;
		if (activeLesson) return hasIncompleteModuleExams;
		return false;
	});

	async function handleNextLesson(): Promise<void> {
		if (!activeLessonId || !activeLesson || isNextLessonLoading) return;

		if (activeLesson.status === 'completed') {
			if (isLastLessonInModule && hasIncompleteModuleExams) return;
			if (nextLesson) {
				moveToLesson(nextLesson);
			} else {
				await goto(resolve(`/courses/${encodeURIComponent(courseId)}` as Pathname));
			}
			return;
		}

		const currentLessonId = activeLessonId;
		const currentModuleId = activeModuleLesson?.module.id;
		const targetLesson = nextLesson;
		const stayOnLesson = needsLessonCompletionBeforeModuleExam || !targetLesson;
		isNextLessonLoading = true;

		try {
			const response = await updateLessonProgressUseCase.exec(currentLessonId, {
				status: 'completed'
			});

			if (!response.success) return;

			showXpToast(response.data?.activity, 'Materi selesai');

			const shouldNavigate = activeLessonId === currentLessonId;
			updateLessonStatus(currentLessonId, 'completed');
			if (currentModuleId) applyModuleStatus(currentModuleId, response.data?.module_status);
			offered = practice.filter(
				({ status, prerequisite }) =>
					status === 'locked' &&
					(prerequisite.type === 'lesson_completed'
						? prerequisite.id === currentLessonId
						: prerequisite.id === currentModuleId && response.data?.module_status === 'completed')
			);
			if (shouldNavigate && offered.length) {
				offerError = '';
				prompt.showModal();
				return;
			}

			if (!stayOnLesson && targetLesson && shouldNavigate) {
				moveToLesson(targetLesson);
			}
		} catch (error) {
			lessonDetailError =
				error instanceof Error ? error.message : 'Gagal memperbarui progres materi.';
		} finally {
			isNextLessonLoading = false;
		}
	}
	async function loadLessonDetail(lessonId: string): Promise<void> {
		const requestId = ++lessonRequestId;
		const requestedCourseId = courseId;
		const isLessonCompleted = moduleLessons
			.flatMap(({ lessons }) => lessons)
			.some((lesson) => lesson.id === lessonId && lesson.status === 'completed');
		lessonDetail = null;
		lessonDetailError = null;
		isLessonLoading = true;

		try {
			const response = await getLessonDetailUseCase.exec(lessonId);
			if (requestId !== lessonRequestId) return;

			if (!response.success || !('data' in response)) {
				throw new Error(response.message);
			}

			if (!isLessonCompleted) {
				const progressResponse = await updateLessonProgressUseCase.exec(lessonId, {
					status: 'in_progress'
				});
				if (requestId !== lessonRequestId) return;

				if (!progressResponse.success) {
					throw new Error(progressResponse.message);
				}

				updateLessonStatus(lessonId, 'in_progress');
				const progressModuleId = moduleLessons.find(({ lessons }) =>
					lessons.some((lesson) => lesson.id === lessonId)
				)?.module.id;
				if (progressModuleId)
					applyModuleStatus(progressModuleId, progressResponse.data?.module_status);
			}

			lessonDetail = response.data;
			if (requestedCourseId === courseId && lessonId === activeLessonId) {
				onLessonOpened?.(lessonId);
			}
		} catch (error) {
			if (requestId !== lessonRequestId) return;
			lessonDetailError = error instanceof Error ? error.message : 'Gagal mengambil detail materi.';
		} finally {
			if (requestId === lessonRequestId) isLessonLoading = false;
		}
	}

	$effect(() => {
		const lessonId = activeLessonId;
		if (!lessonId) return;

		if (lastRequestedLessonKey === lessonId) return;
		lastRequestedLessonKey = lessonId;

		untrack(() => {
			void loadLessonDetail(lessonId);
		});
	});
</script>

<dialog
	aria-labelledby="lesson-practice-title"
	class="m-auto w-[min(94vw,26rem)] rounded-3xl border-2 bg-background p-6 text-foreground shadow-xl backdrop:bg-black/40"
	bind:this={prompt}
>
	<h2 id="lesson-practice-title" class="text-xl font-bold">Materi selesai!</h2>
	<p class="mt-2 text-sm">Coba latihan pendukung ini, atau lanjutkan kursus.</p>
	<ul class="my-5 space-y-2">
		{#each offered as node (node.id)}<li>
				<button
					class="flex w-full items-center justify-between gap-3 rounded-xl border p-3 text-left hover:bg-muted"
					disabled={openingPractice}
					onclick={() => practiceChoice(node)}
				>
					<span class="font-semibold">{node.title}</span>
					<span class="shrink-0 text-sm">{node.estimated_minutes} menit →</span>
				</button>
			</li>{/each}
	</ul>
	{#if offerError}<p role="alert">{offerError}</p>{/if}
	<div class="grid gap-2">
		<Button disabled={openingPractice} onclick={() => practiceChoice(offered[0])}>
			Mulai latihan
		</Button>
		<Button disabled={openingPractice} variant="outline" onclick={() => practiceChoice()}>
			Lanjutkan kursus
		</Button>
		<button onclick={() => prompt.close()}>Tutup</button>
	</div>
</dialog>
{#if practice.length}
	<a
		href={resolve(`/belajar?course=${courseId}` as Pathname)}
		class="mx-5 mt-3 inline-block text-sm font-bold text-primary-ink"
	>
		← Jalur Belajar
	</a>
{/if}

<svelte:head>
	<title>{courseName ?? 'Kursus'} - Gakkobit</title>
	<meta name="description" content={courseName ?? 'Detail kursus'} />
</svelte:head>

{#if errorMessage}
	<div class="p-6">
		<Card.Root>
			<Card.Content class="py-10 text-center">
				<p class="font-semibold text-dusk-900 dark:text-dusk-100">Materi kursus tidak tersedia</p>
				<p class="mt-1 text-sm text-red-600 dark:text-red-400">{errorMessage}</p>
				<Button class="mt-5" type="button" onclick={() => goto(resolve('/courses'))}>
					Kembali ke daftar kursus
				</Button>
			</Card.Content>
		</Card.Root>
	</div>
{:else if moduleLessons.length === 0 || totalLessons === 0}
	<div class="p-6">
		<Card.Root>
			<Card.Content class="py-10 text-center">
				<p class="font-semibold text-dusk-900 dark:text-dusk-100">Belum ada materi</p>
				<p class="mt-1 text-sm text-muted-foreground">
					Modul dan materi untuk kursus ini belum tersedia.
				</p>
			</Card.Content>
		</Card.Root>
	</div>
{:else}
	<div class="flex h-full w-full overflow-hidden">
		<div class="h-full min-w-0 flex-1 overflow-hidden">
			{#if isLessonLoading}
				<LessonContentSkeleton />
			{:else if lessonDetailError}
				<div class="flex h-full items-center justify-center p-6">
					<Card.Root class="w-full max-w-lg">
						<Card.Content class="py-10 text-center">
							<p class="font-semibold text-dusk-900 dark:text-dusk-100">
								Materi tidak dapat dimuat
							</p>
							<p class="mt-1 text-sm text-red-600 dark:text-red-400">{lessonDetailError}</p>
							<Button class="mt-5" type="button" onclick={() => loadLessonDetail(activeLessonId)}>
								Coba lagi
							</Button>
						</Card.Content>
					</Card.Root>
				</div>
			{:else}
				<LessonContent
					lessonId={activeLessonId}
					title={lessonDetail?.title ?? activeLesson?.title ?? 'Materi'}
					content={lessonDetail?.content ?? ''}
					questionSets={lessonDetail?.question_sets ?? []}
					moduleExams={activeModuleExams}
					{canStartModuleExam}
					{startingQuestionSetId}
					questionSetError={questionSetAttemptError}
					previousLessonTitle={previousLesson?.title}
					nextLessonTitle={nextActionTitle}
					{nextActionDisabled}
					onPreviousLesson={previousLesson
						? () => handleLessonSelect(previousLesson.id)
						: undefined}
					onNextLesson={nextActionTitle ? handleNextLesson : undefined}
					onQuestionSetSelect={handleQuestionSetSelect}
					{isNextLessonLoading}
				/>
			{/if}
		</div>

		<LessonSidebar
			{courseName}
			{completedLessons}
			{totalLessons}
			{modules}
			{activeLessonId}
			isOpen={isSidebarOpen}
			onToggle={toggleSidebar}
			onLessonSelect={handleLessonSelect}
		/>
	</div>
{/if}
