import { beforeEach, describe, expect, it, vi } from 'vitest';
import type { CourseDetail, Status } from '$features/course/domain/entities/course.entity';
import type { ModuleLesson } from '$features/course/domain/entities/lesson.entity';
import { HttpError } from '$lib/http/http-error';
import { loadDashboardCourseResume, selectDashboardCourseResume } from './dashboard-course-resume';

const mock = vi.hoisted(() => ({
	getCourse: vi.fn(),
	getModules: vi.fn(),
	getHistory: vi.fn()
}));

vi.mock('$dependencies/course.dependency', () => ({
	getCourseDetailUseCase: { exec: mock.getCourse },
	getCourseModulesUseCase: { exec: mock.getModules }
}));
vi.mock('$dependencies/activity.dependency', () => ({
	activityRepository: { getHistory: mock.getHistory }
}));

const course: CourseDetail = {
	id: 'course',
	slug: 'hiragana',
	title: 'Bahasa Jepang Dasar',
	description: '',
	total_minutes: 15,
	total_lessons: 3,
	level: { id: 'level', code: 'N5', name: 'Pemula' },
	modules: []
};

function moduleLessons(id: string, status: Status, lessons: [string, Status][]): ModuleLesson {
	return {
		module: {
			id,
			slug: id,
			title: `Modul ${id}`,
			description: '',
			is_mandatory: true,
			is_entry: false,
			estimated_minutes: 5,
			status
		},
		lessons: lessons.map(([id, status]) => ({ id, slug: id, title: id, status, question_sets: [] }))
	};
}

const modules = [
	moduleLessons('1', 'completed', [['a', 'completed']]),
	moduleLessons('2', 'locked', [['b', 'locked']]),
	moduleLessons('3', 'unlocked', [['c', 'unlocked']])
];

beforeEach(() => {
	vi.resetAllMocks();
	mock.getCourse.mockResolvedValue({ data: course });
	mock.getModules.mockResolvedValue({ data: modules });
});

describe('dashboard course resume', () => {
	it('resumes the last opened lesson over another lesson in progress', () => {
		const active = moduleLessons('1', 'in_progress', [
			['a', 'in_progress'],
			['b', 'in_progress']
		]);
		expect(selectDashboardCourseResume(course, [active], 'b')).toMatchObject({
			kind: 'lesson',
			lessonId: 'b'
		});
	});

	it('skips locked lessons when choosing what follows a completed lesson', () => {
		expect(selectDashboardCourseResume(course, modules, 'a')).toMatchObject({
			kind: 'lesson',
			lessonId: 'c',
			completedLessons: 1,
			totalLessons: 3
		});
	});

	it('returns to the last lesson of a module that still has to be completed', () => {
		const pendingExam = moduleLessons('1', 'in_progress', [
			['a', 'completed'],
			['b', 'completed']
		]);
		expect(selectDashboardCourseResume(course, [pendingExam, modules[2]], 'a')).toMatchObject({
			kind: 'module',
			lessonId: 'b'
		});
	});

	it('uses the latest available lesson from history if the browser course is gone', async () => {
		mock.getCourse.mockRejectedValueOnce(new HttpError(404, 'Kursus tidak ditemukan'));
		mock.getHistory.mockResolvedValue({
			items: [
				{ action: null },
				{ action: { type: 'open_material', target: 'lesson', target_id: 'a', parent_id: 'course' } }
			]
		});

		await expect(
			loadDashboardCourseResume({ courseId: 'removed', lessonId: 'old' })
		).resolves.toMatchObject({
			kind: 'lesson',
			lessonId: 'c'
		});
		expect(mock.getHistory.mock.calls[0][0].get('kind')).toBe('lesson_completed');
	});
});
