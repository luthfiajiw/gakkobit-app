import type { PageServerLoad } from './$types';
import { loadLockedPractice } from '$features/belajar/presentation/server/belajar-assessment-unlocks';

export const load: PageServerLoad = async ({ params, url }) => {
	const courseId = url.searchParams.get('courseId');
	const lessonId = url.searchParams.get('lessonId');
	const backHref = courseId ? `/courses/${encodeURIComponent(courseId)}/lessons` : '/courses';

	return {
		questionSetId: params.id,
		courseId,
		lessonId,
		lockedPractice: await loadLockedPractice(courseId, lessonId, url.searchParams.get('moduleId')),
		backHref,
		errorMessage:
			courseId && lessonId ? null : 'Kursus atau materi untuk set soal ini tidak ditemukan.'
	};
};
