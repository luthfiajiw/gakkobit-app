import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { flushSync, mount, unmount } from 'svelte';
import type { ActivityAwardSummary } from '$features/activity/domain/entities/activity.entity';
import type { QuestionSet } from '$features/question/domain/entities/question.entity';
import type { Course, Module, Status } from '../../domain/entities/course.entity';
import type { Lesson, ModuleLesson } from '../../domain/entities/lesson.entity';
import type { CourseLearningContext } from '../contexts/course-learning-context';
import Fixture from './lesson-view.test-fixture.svelte';
import '../../../../routes/layout.css';

const mock = vi.hoisted(() => ({
	getLessonDetail: vi.fn(),
	updateProgress: vi.fn(),
	goto: vi.fn(),
	action: vi.fn(),
	toastSuccess: vi.fn()
}));

vi.mock('$dependencies/belajar.dependency', () => ({
	learningPathRepository: { action: mock.action }
}));

vi.mock('svelte-sonner', () => ({
	toast: {
		success: mock.toastSuccess
	}
}));

vi.mock('$dependencies/course.dependency', () => ({
	getLessonDetailUseCase: { exec: mock.getLessonDetail },
	updateLessonProgressUseCase: { exec: mock.updateProgress }
}));
vi.mock('$dependencies/question.dependency', () => ({
	startQuestionSetAttemptUseCase: { exec: vi.fn() }
}));
vi.mock('$app/navigation', () => ({ goto: mock.goto }));
vi.mock('$app/paths', () => ({ resolve: (path: string) => path }));
vi.mock('$env/dynamic/public', () => ({ env: {} }));

const course = { id: 'course-1', title: 'Kursus Uji' } as Course;

function lesson(id: string, status: Status): Lesson {
	return { id, slug: id, title: `Materi ${id}`, status, question_sets: [] };
}

function moduleLesson(id: string, status: Status, lessons: Lesson[]): ModuleLesson {
	return { module: { id, title: `Modul ${id}`, status } as Module, lessons };
}

function exam(isPassed: boolean): QuestionSet {
	return {
		id: 'exam-1',
		title: 'Ujian Modul',
		kind: 'final_exam',
		is_passed: isPassed,
		question_count: 5
	} as QuestionSet;
}

function createLearning(
	moduleLessons: ModuleLesson[],
	lessonId: string | null,
	options?: { moduleId?: string; preferFirstLesson?: boolean }
) {
	let selectedModule = $state<Module | null>(
		moduleLessons.find((entry) =>
			options?.moduleId
				? entry.module.id === options.moduleId
				: entry.lessons.some((item) => item.id === lessonId)
		)?.module ?? null
	);
	let selectedLessonId = $state<string | null>(lessonId);
	let preferFirstLesson = $state<boolean>(Boolean(options?.preferFirstLesson));
	const learning = {
		get course() {
			return course;
		},
		get module() {
			return selectedModule;
		},
		get lessonId() {
			return selectedLessonId;
		},
		get preferFirstLesson() {
			return preferFirstLesson;
		},
		select: vi.fn((_course: Course, nextModule: Module, selectOptions) => {
			const nextPreferFirst = Boolean(selectOptions?.preferFirstLesson);
			if (nextPreferFirst || selectedModule?.id !== nextModule.id) {
				selectedLessonId = null;
			}
			selectedModule = nextModule;
			preferFirstLesson = nextPreferFirst;
		}),
		selectLesson: vi.fn((id: string | null) => {
			selectedLessonId = id;
			preferFirstLesson = false;
		})
	} satisfies CourseLearningContext;
	return learning;
}

let component: ReturnType<typeof mount> | undefined;

function render(
	moduleLessons: ModuleLesson[],
	lessonId: string | null,
	moduleExams: Record<string, QuestionSet[]> = {},
	options?: { moduleId?: string; preferFirstLesson?: boolean }
) {
	const learning = createLearning(moduleLessons, lessonId, options);
	component = mount(Fixture, {
		target: document.body,
		props: { learning, moduleLessons, moduleExams }
	});
	return learning;
}

function findButton(label: string): HTMLButtonElement | undefined {
	const content = document.body.querySelector('article');
	if (!content) return undefined;
	return Array.from(content.querySelectorAll('button')).find((button) =>
		button.textContent?.includes(label)
	);
}

async function waitForButton(label: string): Promise<HTMLButtonElement> {
	await vi.waitFor(() => expect(findButton(label)).toBeTruthy());
	return findButton(label)!;
}

async function click(label: string) {
	const button = await waitForButton(label);
	await vi.waitFor(() => expect(button.disabled, button.outerHTML).toBe(false));
	button.click();
	flushSync();
}

function progress(
	moduleId: string,
	status: Status,
	moduleStatus: Status,
	activity?: ActivityAwardSummary
) {
	return {
		success: true,
		message: 'ok',
		data: {
			user_id: 'user-1',
			lesson_id: 'lesson',
			module_id: moduleId,
			status,
			module_status: moduleStatus,
			completed_at: null,
			updated_at: '2026-01-01T00:00:00Z',
			...(activity ? { activity } : {})
		}
	};
}

beforeEach(() => {
	mock.getLessonDetail.mockImplementation(async (id: string) => ({
		success: true,
		message: 'ok',
		data: { ...lesson(id, 'in_progress'), content: '<p>Isi materi</p>' }
	}));
});

afterEach(() => {
	if (component) void unmount(component);
	component = undefined;
	document.body.innerHTML = '';
	vi.clearAllMocks();
});

describe('LessonView module progress synchronization', () => {
	it('allows advancing even if the optional skip request fails', async () => {
		mock.updateProgress.mockImplementation(async (_id: string, body: { status: Status }) =>
			progress('m1', body.status, 'in_progress')
		);
		mock.action.mockRejectedValueOnce(new Error('offline'));
		const moduleLessons = [
			moduleLesson('m1', 'in_progress', [lesson('l1', 'in_progress'), lesson('l2', 'locked')])
		];
		const learning = createLearning(moduleLessons, 'l1');
		component = mount(Fixture, {
			target: document.body,
			props: {
				learning,
				moduleLessons,
				moduleExams: {},
				practice: [
					{
						id: 'extra',
						type: 'kotoba',
						title: 'Salam',
						prerequisite: {
							type: 'lesson_completed',
							id: 'l1',
							title: 'Materi',
							is_completed: false
						},
						status: 'locked',
						total_items: 1,
						completed_items: 0,
						estimated_minutes: 2,
						skipped: false
					}
				]
			}
		});
		await click('Materi l2');
		await vi.waitFor(() =>
			expect(document.querySelector('dialog[open]')?.textContent).toContain('Salam')
		);
		const skip = [...document.querySelectorAll<HTMLButtonElement>('dialog[open] button')].find(
			(b) => b.textContent?.includes('Lanjutkan kursus')
		);
		skip!.click();
		await vi.waitFor(() => expect(learning.selectLesson).toHaveBeenCalledWith('l2'));
		expect(mock.action).toHaveBeenCalledWith('extra', 'skip');
	});
	it('syncs module_status from opening an uncompleted lesson into the course learning context', async () => {
		mock.updateProgress.mockResolvedValue(progress('m1', 'in_progress', 'in_progress'));
		const learning = render(
			[moduleLesson('m1', 'unlocked', [lesson('l1', 'unlocked'), lesson('l2', 'locked')])],
			'l1'
		);

		await vi.waitFor(() => expect(learning.select).toHaveBeenCalled());
		expect(mock.updateProgress).toHaveBeenCalledWith('l1', { status: 'in_progress' });
		const [, syncedModule] = learning.select.mock.calls[0];
		expect(syncedModule).toMatchObject({ id: 'm1', status: 'in_progress' });
	});

	it('completes a module without a final exam, unlocks the next module and advances', async () => {
		mock.updateProgress.mockImplementation(async (_id: string, body: { status: Status }) =>
			body.status === 'completed'
				? progress('m1', 'completed', 'completed')
				: progress('m1', 'in_progress', 'in_progress')
		);
		const learning = render(
			[
				moduleLesson('m1', 'in_progress', [lesson('l1', 'in_progress')]),
				moduleLesson('m2', 'locked', [lesson('l2', 'locked')])
			],
			'l1'
		);

		await click('Materi l2');

		await vi.waitFor(() => expect(learning.selectLesson).toHaveBeenCalledWith('l2'));
		expect(mock.updateProgress).toHaveBeenCalledWith('l1', { status: 'completed' });
		expect(learning.select).toHaveBeenCalledWith(
			course,
			expect.objectContaining({ id: 'm1', status: 'completed' })
		);
		expect(learning.select).toHaveBeenCalledWith(
			course,
			expect.objectContaining({ id: 'm2', status: 'unlocked' })
		);
	});

	it('opens the requested lesson and remembers the lesson reached with Next', async () => {
		mock.updateProgress.mockImplementation(async (_id: string, body: { status: Status }) =>
			progress('m1', body.status, 'in_progress')
		);
		const moduleLessons = [
			moduleLesson('m1', 'in_progress', [
				lesson('l1', 'in_progress'),
				lesson('l2', 'in_progress'),
				lesson('l3', 'locked')
			])
		];
		const onLessonOpened = vi.fn();
		component = mount(Fixture, {
			target: document.body,
			props: {
				learning: createLearning(moduleLessons, 'l1'),
				moduleLessons,
				moduleExams: {},
				requestedLessonId: 'l2',
				onLessonOpened
			}
		});

		await vi.waitFor(() => expect(onLessonOpened).toHaveBeenCalledWith('l2'));
		await click('Materi l3');
		await vi.waitFor(() => expect(onLessonOpened).toHaveBeenLastCalledWith('l3'));
		expect(mock.getLessonDetail).not.toHaveBeenCalledWith('l1');
	});

	it('stays on the last lesson of a module with an incomplete final exam and unlocks the exam', async () => {
		mock.updateProgress.mockImplementation(async (_id: string, body: { status: Status }) =>
			progress('m1', body.status, 'in_progress')
		);
		const learning = render(
			[
				moduleLesson('m1', 'in_progress', [lesson('l1', 'in_progress')]),
				moduleLesson('m2', 'locked', [lesson('l2', 'locked')])
			],
			'l1',
			{ m1: [exam(false)] }
		);

		const examButton = await waitForButton('Mulai Ujian');
		expect(examButton.disabled).toBe(true);

		await click('Selesaikan Materi');

		await vi.waitFor(() => expect(findButton('Mulai Ujian')?.disabled).toBe(false));
		expect(learning.selectLesson).not.toHaveBeenCalled();
		expect(mock.updateProgress).toHaveBeenCalledWith('l1', { status: 'completed' });
		const nextButton = findButton('Materi l2');
		expect(nextButton).toBeTruthy();
		expect(nextButton?.disabled).toBe(true);
	});

	it('finishes the last lesson of the course, then returns to the course detail', async () => {
		mock.updateProgress.mockImplementation(async (_id: string, body: { status: Status }) =>
			progress('m1', body.status, body.status === 'completed' ? 'completed' : 'in_progress')
		);
		const learning = render(
			[moduleLesson('m1', 'in_progress', [lesson('l1', 'in_progress')])],
			'l1'
		);

		await click('Selesaikan Materi');
		await waitForButton('Kembali ke Detail Kursus');
		expect(learning.selectLesson).not.toHaveBeenCalled();
		expect(mock.goto).not.toHaveBeenCalled();

		await click('Kembali ke Detail Kursus');
		await vi.waitFor(() => expect(mock.goto).toHaveBeenCalledWith('/courses/course-1'));
	});

	it('opens the first lesson of the selected module when preferFirstLesson is set even if another module lesson was previously selected', async () => {
		mock.updateProgress.mockResolvedValue(progress('m1', 'in_progress', 'in_progress'));
		render(
			[
				moduleLesson('m1', 'in_progress', [lesson('l1', 'completed'), lesson('l2', 'in_progress')]),
				moduleLesson('m2', 'completed', [lesson('l3', 'completed')])
			],
			'l3',
			{},
			{ moduleId: 'm1', preferFirstLesson: true }
		);

		await vi.waitFor(() => expect(mock.getLessonDetail).toHaveBeenCalledWith('l1'));
		expect(mock.getLessonDetail).not.toHaveBeenCalledWith('l3');
	});

	it('triggers XP toast when completing a lesson awards XP and advances without blocking navigation', async () => {
		mock.updateProgress.mockImplementation(async (_id: string, body: { status: Status }) =>
			body.status === 'completed'
				? progress('m1', 'completed', 'in_progress', {
						xp_awarded: 10,
						today_xp: 30,
						daily_xp_goal: 50,
						current_streak: 3
					})
				: progress('m1', 'in_progress', 'in_progress')
		);
		const learning = render(
			[moduleLesson('m1', 'in_progress', [lesson('l1', 'in_progress'), lesson('l2', 'locked')])],
			'l1'
		);

		await click('Materi l2');

		await vi.waitFor(() => expect(learning.selectLesson).toHaveBeenCalledWith('l2'));
		expect(mock.toastSuccess).toHaveBeenCalledTimes(1);
		expect(mock.toastSuccess).toHaveBeenCalledWith('+10 XP · Materi selesai', {
			description: 'Hari ini 30/50 XP',
			duration: 3000
		});
	});

	it('does not trigger XP toast when completing a lesson returns xp_awarded 0 or no activity', async () => {
		mock.updateProgress.mockImplementation(async (_id: string, body: { status: Status }) =>
			body.status === 'completed'
				? progress('m1', 'completed', 'in_progress', {
						xp_awarded: 0,
						today_xp: 30,
						daily_xp_goal: 50,
						current_streak: 3
					})
				: progress('m1', 'in_progress', 'in_progress')
		);
		const learning = render(
			[moduleLesson('m1', 'in_progress', [lesson('l1', 'in_progress'), lesson('l2', 'locked')])],
			'l1'
		);

		await click('Materi l2');

		await vi.waitFor(() => expect(learning.selectLesson).toHaveBeenCalledWith('l2'));
		expect(mock.toastSuccess).not.toHaveBeenCalled();

		vi.clearAllMocks();
		mock.getLessonDetail.mockImplementation(async (id: string) => ({
			success: true,
			message: 'ok',
			data: { ...lesson(id, 'in_progress'), content: '<p>Isi materi</p>' }
		}));
		if (component) void unmount(component);

		mock.updateProgress.mockImplementation(async (_id: string, body: { status: Status }) =>
			body.status === 'completed'
				? progress('m1', 'completed', 'in_progress')
				: progress('m1', 'in_progress', 'in_progress')
		);
		const learningNoActivity = render(
			[moduleLesson('m1', 'in_progress', [lesson('l1', 'in_progress'), lesson('l2', 'locked')])],
			'l1'
		);

		await click('Materi l2');

		await vi.waitFor(() => expect(learningNoActivity.selectLesson).toHaveBeenCalledWith('l2'));
		expect(mock.toastSuccess).not.toHaveBeenCalled();
	});
});
