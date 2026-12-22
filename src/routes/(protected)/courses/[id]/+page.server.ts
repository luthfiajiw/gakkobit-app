import { getCourseDetailUseCase } from '$dependencies/course.dependency';
import { learningPathRepository } from '$dependencies/belajar.dependency';
import { env } from '$env/dynamic/private';
import type { PageServerLoad } from './$types';

export const load: PageServerLoad = async ({ params }) => {
	try {
		const [response, stats] = await Promise.all([
			getCourseDetailUseCase.exec(params.id),
			env.LEARNING_PATH_ENABLED === 'false'
				? null
				: learningPathRepository
						.path(params.id)
						.then((path) => path.summary)
						.catch(() => null)
		]);

		return {
			course: response.data,
			stats,
			courseError: null
		};
	} catch (error) {
		return {
			course: null,
			courseError: error instanceof Error ? error.message : 'Gagal mengambil detail kursus.'
		};
	}
};
