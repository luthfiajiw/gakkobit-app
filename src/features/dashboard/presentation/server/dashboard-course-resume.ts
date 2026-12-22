import { activityRepository } from '$dependencies/activity.dependency';
import { getCourseDetailUseCase, getCourseModulesUseCase } from '$dependencies/course.dependency';
import type { CourseDetail } from '$features/course/domain/entities/course.entity';
import type { ModuleLesson } from '$features/course/domain/entities/lesson.entity';
import type { CourseResumeSelection } from '$features/course/presentation/models/course-resume-selection';
import { HttpError } from '$lib/http/http-error';

type ResumeCourse = Pick<CourseDetail, 'id' | 'title' | 'thumbnail_url'>;

export type DashboardCourseResume =
	| {
			kind: 'lesson' | 'module';
			course: ResumeCourse;
			moduleTitle: string;
			lessonId: string;
			lessonTitle: string;
			completedLessons: number;
			totalLessons: number;
	  }
	| { kind: 'course' | 'completed'; course: ResumeCourse }
	| { kind: 'empty' | 'error' };

export function selectDashboardCourseResume(
	course: CourseDetail,
	modules: ModuleLesson[],
	lastLessonId: string
): DashboardCourseResume | null {
	const lessons = modules.flatMap((entry) => entry.lessons.map((lesson) => ({ entry, lesson })));
	const lastIndex = lessons.findIndex(({ lesson }) => lesson.id === lastLessonId);
	if (lastIndex === -1) return null;

	const summary = { id: course.id, title: course.title, thumbnail_url: course.thumbnail_url };
	if (course.progress?.is_completed) return { kind: 'completed', course: summary };

	const last = lessons[lastIndex];
	const accessible = lessons.filter(
		({ entry, lesson }) => entry.module.status !== 'locked' && lesson.status !== 'locked'
	);
	const inProgress = accessible.find(({ lesson }) => lesson.status === 'in_progress');
	const nextLesson =
		(last.entry.module.status !== 'locked' && last.lesson.status === 'in_progress'
			? last
			: inProgress) ??
		lessons
			.slice(lastIndex + 1)
			.find(
				({ entry, lesson }) => entry.module.status !== 'locked' && lesson.status === 'unlocked'
			) ??
		accessible.find(({ lesson }) => lesson.status === 'unlocked');

	// A module can still require its final exam after all its lessons are completed.
	const moduleExamLesson =
		last.entry.module.status === 'in_progress' &&
		last.entry.lessons.every((lesson) => lesson.status === 'completed')
			? last.entry.lessons.at(-1)
			: undefined;
	const target = moduleExamLesson ? { entry: last.entry, lesson: moduleExamLesson } : nextLesson;
	if (!target) return { kind: 'course', course: summary };

	return {
		kind: moduleExamLesson ? 'module' : 'lesson',
		course: summary,
		moduleTitle: target.entry.module.title,
		lessonId: target.lesson.id,
		lessonTitle: target.lesson.title,
		completedLessons: lessons.filter(({ lesson }) => lesson.status === 'completed').length,
		totalLessons: lessons.length
	};
}

async function getCourseResume(
	selection: CourseResumeSelection
): Promise<DashboardCourseResume | null> {
	try {
		const [course, modules] = await Promise.all([
			getCourseDetailUseCase.exec(selection.courseId),
			getCourseModulesUseCase.exec(selection.courseId)
		]);
		return selectDashboardCourseResume(course.data, modules.data, selection.lessonId);
	} catch (error) {
		if (error instanceof HttpError && error.status === 404) return null;
		throw error;
	}
}

export async function loadDashboardCourseResume(
	recentLesson: CourseResumeSelection | null
): Promise<DashboardCourseResume> {
	if (recentLesson) {
		const resume = await getCourseResume(recentLesson);
		if (resume) return resume;
	}

	const history = await activityRepository.getHistory(
		new URLSearchParams({ kind: 'lesson_completed', limit: '10' })
	);
	const latestLesson = history.items.find(
		({ action }) =>
			action?.type === 'open_material' &&
			action.target === 'lesson' &&
			action.parent_id &&
			(action.parent_id !== recentLesson?.courseId || action.target_id !== recentLesson?.lessonId)
	)?.action;
	if (!latestLesson?.parent_id) return { kind: 'empty' };

	return (
		(await getCourseResume({
			courseId: latestLesson.parent_id,
			lessonId: latestLesson.target_id
		})) ?? { kind: 'empty' }
	);
}
