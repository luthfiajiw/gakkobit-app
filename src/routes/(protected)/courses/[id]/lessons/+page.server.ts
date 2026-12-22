import { getCourseModulesUseCase } from '$dependencies/course.dependency';
import { learningPathRepository } from '$dependencies/belajar.dependency';
import { env } from '$env/dynamic/private';
import type { QuestionSet } from '$features/question/domain/entities/question.entity';
import type { PageServerLoad } from './$types';

export const load: PageServerLoad = async ({ params, fetch, url }) => {
	try {
		const [response, path] = await Promise.all([
			getCourseModulesUseCase.exec(params.id),
			env.LEARNING_PATH_ENABLED === 'false'
				? null
				: learningPathRepository.path(params.id).catch(() => null)
		]);
		const moduleExams: Record<string, QuestionSet[]> = {};
		await Promise.all(
			response.data.map(async ({ module }) => {
				const result = await fetch(
					`/api/v1/modules/${encodeURIComponent(module.id)}/question-sets`,
					{ method: 'GET' }
				);
				moduleExams[module.id] = result.ok
					? ((await result.json()) as { data: QuestionSet[] }).data
					: [];
			})
		);

		const requestedModule = response.data.find(
			({ module }) => module.id === url.searchParams.get('module')
		);
		const available = requestedModule?.lessons.filter((lesson) => lesson.status !== 'locked') ?? [];
		return {
			courseId: params.id,
			requestedLessonId:
				url.searchParams.get('lesson') ??
				available.find((lesson) => lesson.status !== 'completed')?.id ??
				available.at(-1)?.id ??
				null,
			moduleLessons: response.data,
			practice: path?.units.flatMap((unit) => unit.activities) ?? [],
			moduleExams,
			moduleLessonsError: null
		};
	} catch (error) {
		return {
			courseId: params.id,
			requestedLessonId: null,
			moduleLessons: [],
			moduleExams: {},
			moduleLessonsError:
				error instanceof Error ? error.message : 'Gagal mengambil modul dan materi kursus.'
		};
	}
};
