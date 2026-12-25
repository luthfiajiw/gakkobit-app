import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { page } from 'vitest/browser';
import { flushSync, mount, unmount } from 'svelte';
import type { PathSummary } from '$features/belajar/domain/entities/belajar-path.entity';
import type { Course, CourseDetail, Module, Status } from '../../domain/entities/course.entity';
import type { CourseLearningContext } from '../contexts/course-learning-context.svelte';
import Fixture from './course-detail-view.test-fixture.svelte';
import '../../../../routes/layout.css';

const mock = vi.hoisted(() => ({
	updateModuleProgress: vi.fn(),
	goto: vi.fn()
}));

vi.mock('$dependencies/course.dependency', () => ({
	updateModuleProgressUseCase: { exec: mock.updateModuleProgress }
}));
vi.mock('$app/navigation', () => ({ goto: mock.goto }));
vi.mock('$app/paths', () => ({ resolve: (path: string) => path }));
vi.mock('$env/dynamic/public', () => ({ env: {} }));

function createModule(id: string, title: string, status: Status, isEntry = false): Module {
	return {
		id,
		slug: id,
		title,
		description: `Deskripsi ${title}`,
		is_mandatory: true,
		is_entry: isEntry,
		status,
		estimated_minutes: 60
	};
}

function createCourse(modules: Module[]): CourseDetail {
	return {
		id: 'course-1',
		slug: 'course-1',
		title: 'Dasar Bahasa Jepang',
		description: 'Kursus pengenalan bahasa Jepang',
		total_minutes: 180,
		total_lessons: 12,
		level: { id: 'lvl-1', code: 'N5', name: 'Pemula' },
		modules
	};
}

function createLearning() {
	let selectedCourse = $state<Course | null>(null);
	let selectedModule = $state<Module | null>(null);
	let selectedLessonId = $state<string | null>(null);
	let preferFirstLesson = $state(false);

	return {
		get course() {
			return selectedCourse;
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
		select: vi.fn((course: Course, module: Module, options) => {
			selectedCourse = course;
			selectedModule = module;
			selectedLessonId = null;
			preferFirstLesson = Boolean(options?.preferFirstLesson);
		}),
		selectLesson: vi.fn((lessonId: string | null) => {
			selectedLessonId = lessonId;
			preferFirstLesson = false;
		})
	} satisfies CourseLearningContext;
}

let component: ReturnType<typeof mount> | undefined;

function render(course: CourseDetail | null, practiceStats: PathSummary | null = null) {
	const learning = createLearning();
	component = mount(Fixture, {
		target: document.body,
		props: { learning, course, practiceStats }
	});
	flushSync();
	return learning;
}

function findModuleButton(title: string): HTMLButtonElement | undefined {
	return Array.from(document.body.querySelectorAll('button')).find((button) =>
		button.textContent?.includes(title)
	);
}

beforeEach(() => {
	mock.goto.mockResolvedValue(undefined);
	mock.updateModuleProgress.mockResolvedValue({ success: true, message: 'ok' });
});

afterEach(() => {
	if (component) void unmount(component);
	component = undefined;
	document.body.innerHTML = '';
	vi.clearAllMocks();
});

describe('CourseDetailView', () => {
	it.each([1440, 375])('lays out the optional practice summary at %i px', async (width) => {
		const viewport = { width: innerWidth, height: innerHeight };
		try {
			await page.viewport(width, 800);
			render(createCourse([createModule('m1', 'Hiragana', 'unlocked', true)]), {
				total_activities: 1,
				completed_activities: 0,
				unlocked_activities: 1,
				estimated_minutes: 5,
				completion_percentage: 0
			});

			const practice = page.getByRole('region', { name: 'Latihan Opsional' });
			await expect.element(practice.getByText('0/1', { exact: true })).toBeVisible();
			await expect.element(practice.getByText('1', { exact: true })).toBeVisible();
			await expect.element(practice.getByText('5 menit', { exact: true })).toBeVisible();
			await expect
				.element(practice.getByRole('link', { name: 'Buka Jalur Belajar' }))
				.toHaveAttribute('href', '/belajar?course=course-1');

			const card = practice.element().getBoundingClientRect();
			const progressCard = page
				.getByRole('progressbar', { name: 'Progres kursus' })
				.element()
				.closest('[data-slot=card]')!
				.getBoundingClientRect();
			expect(card.left).toBe(progressCard.left);
			expect(card.right).toBe(progressCard.right);
			expect(card.top).toBeGreaterThan(progressCard.bottom);
			if (width > 1024) {
				expect(card.left).toBeGreaterThan(width / 2);
			} else {
				expect(card.width).toBeGreaterThan(width / 2);
				expect(card.right).toBeLessThanOrEqual(width);
			}
		} finally {
			await page.viewport(viewport.width, viewport.height);
		}
	});

	it('hides only the duration row when estimated duration is zero', async () => {
		render(createCourse([createModule('m1', 'Hiragana', 'unlocked', true)]), {
			total_activities: 1,
			completed_activities: 0,
			unlocked_activities: 1,
			estimated_minutes: 0,
			completion_percentage: 0
		});

		const practice = page.getByRole('region', { name: 'Latihan Opsional' });
		await expect.element(practice.getByText('0/1', { exact: true })).toBeVisible();
		await expect.element(practice.getByText('1', { exact: true })).toBeVisible();
		await expect.element(practice.getByRole('link', { name: 'Buka Jalur Belajar' })).toBeVisible();
		expect(practice.getByText('Estimasi durasi', { exact: true }).query()).toBeNull();
		expect(practice.getByText('0 menit', { exact: true }).query()).toBeNull();
	});

	it.each([4, 10])('shows all %i modules without a toggle', (count) => {
		const titles = Array.from({ length: count }, (_, index) => `Materi ${index + 1}`);
		render(createCourse(titles.map((title) => createModule(title, title, 'locked'))));

		expect(page.getByRole('heading', { name: /^Materi \d+$/ }).elements()).toHaveLength(count);
		expect(page.getByRole('button', { name: /Lihat Selengkapnya|Sembunyikan/ }).query()).toBeNull();
	});

	it('shows the first ten modules and expands or collapses the rest from the bottom', async () => {
		const titles = Array.from({ length: 12 }, (_, index) => `Materi ${index + 1}`);
		render(createCourse(titles.map((title) => createModule(title, title, 'locked'))));

		const visibleTitles = () =>
			page
				.getByRole('heading', { name: /^Materi \d+$/ })
				.elements()
				.map((el) => el.textContent);
		const showMore = page.getByRole('button', { name: 'Lihat Selengkapnya' });
		expect(visibleTitles()).toEqual(titles.slice(0, 10));
		await expect.element(showMore).toHaveAttribute('aria-expanded', 'false');
		await showMore.click();

		const collapse = page.getByRole('button', { name: 'Sembunyikan' });
		expect(visibleTitles()).toEqual(titles);
		await expect.element(collapse).toHaveAttribute('aria-expanded', 'true');
		const lastModule = page.getByRole('heading', { name: 'Materi 12' }).element();
		expect(collapse.element().getBoundingClientRect().top).toBeGreaterThan(
			lastModule.getBoundingClientRect().bottom
		);
		await collapse.click();

		expect(visibleTitles()).toEqual(titles.slice(0, 10));
		await expect.element(showMore).toHaveAttribute('aria-expanded', 'false');
	});

	it('navigates to the lessons page for the clicked module without changing any module status', async () => {
		const hiragana = createModule('m1', 'Hiragana', 'completed', true);
		const katakana = createModule('m2', 'Katakana', 'unlocked');
		const kanji = createModule('m3', 'Kanji', 'locked');
		const course = createCourse([hiragana, katakana, kanji]);
		const learning = render(course);

		const lockedButton = findModuleButton('Kanji');
		expect(lockedButton?.disabled).toBe(true);

		const katakanaButton = findModuleButton('Katakana');
		expect(katakanaButton?.disabled).toBe(false);
		katakanaButton?.click();
		flushSync();

		await vi.waitFor(() => expect(mock.goto).toHaveBeenCalledWith('/courses/course-1/lessons'));
		expect(mock.updateModuleProgress).not.toHaveBeenCalled();
		expect(learning.select).toHaveBeenCalledWith(course, katakana, { preferFirstLesson: true });
	});

	it('shows congratulatory card when all modules are completed and still allows clicking completed modules', async () => {
		const modules = [
			createModule('m1', 'Hiragana', 'completed', true),
			createModule('m2', 'Katakana', 'completed'),
			createModule('m3', 'Angka', 'completed')
		];
		const course = createCourse(modules);
		const learning = render(course);

		expect(document.body.textContent).toContain('Selamat!');
		expect(document.body.textContent).toContain('Kamu sudah menyelesaikan semua modul');
		expect(document.body.textContent).toContain('3/3 Modul Selesai');
		expect(document.body.textContent).not.toContain('Belum ada modul yang dapat dipelajari.');

		const hiraganaButton = findModuleButton('Hiragana');
		expect(hiraganaButton?.disabled).toBe(false);
		hiraganaButton?.click();
		flushSync();

		await vi.waitFor(() => expect(mock.goto).toHaveBeenCalledWith('/courses/course-1/lessons'));
		expect(mock.updateModuleProgress).not.toHaveBeenCalled();
		expect(learning.select).toHaveBeenCalledWith(course, modules[0], { preferFirstLesson: true });

		const browseButton = findModuleButton('Jelajahi Kursus Lain');
		expect(browseButton).toBeTruthy();
	});

	it('shows empty state when no modules are unlocked and not all completed', () => {
		const course = createCourse([
			createModule('m1', 'Hiragana', 'locked', true),
			createModule('m2', 'Katakana', 'locked')
		]);
		render(course);

		expect(document.body.textContent).toContain('Belum ada modul yang dapat dipelajari.');
		expect(document.body.textContent).not.toContain('Selamat!');
		expect(page.getByRole('region', { name: 'Latihan Opsional' }).query()).toBeNull();
	});

	it('displays exact hours and minutes for module and course durations without rounding', () => {
		const hiragana = {
			...createModule('m1', 'Hiragana', 'in_progress', true),
			estimated_minutes: 90
		};
		const katakana = { ...createModule('m2', 'Katakana', 'unlocked'), estimated_minutes: 45 };
		const course = {
			...createCourse([hiragana, katakana]),
			total_minutes: 135
		};
		render(course);

		const text = document.body.textContent ?? '';
		expect(text).toContain('1 jam 30 menit');
		expect(text).toContain('45 menit');
		expect(text).toContain('2 jam 15 menit');
	});
});
