import { getListCoursesUseCase } from '$dependencies/course.dependency';
import {
	courseResumeCookieName,
	readCourseResumeSelection
} from '$features/course/presentation/models/course-resume-selection';
import { loadDashboardCourseResume } from '$features/dashboard/presentation/server/dashboard-course-resume';
import type { PageServerLoad } from './$types';

export const load: PageServerLoad = async ({ cookies, locals }) => {
	const recentLesson = locals.user
		? readCourseResumeSelection(cookies.get(courseResumeCookieName), locals.user.id)
		: null;
	const [catalog, resume] = await Promise.allSettled([
		getListCoursesUseCase.exec(),
		loadDashboardCourseResume(recentLesson)
	]);

	return {
		courses: catalog.status === 'fulfilled' ? catalog.value.data : [],
		courseError:
			catalog.status === 'fulfilled'
				? null
				: catalog.reason instanceof Error
					? catalog.reason.message
					: 'Gagal mengambil daftar kursus.',
		resume: resume.status === 'fulfilled' ? resume.value : { kind: 'error' as const }
	};
};
