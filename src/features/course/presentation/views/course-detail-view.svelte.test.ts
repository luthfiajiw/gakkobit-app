import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { flushSync, mount, unmount } from 'svelte';
import type { Course, CourseDetail, Module, Status } from '../../domain/entities/course.entity';
import type { CourseLearningContext } from '../contexts/course-learning-context';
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

function render(course: CourseDetail | null) {
	const learning = createLearning();
	component = mount(Fixture, {
		target: document.body,
		props: { learning, course }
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
