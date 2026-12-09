import { redirect } from '@sveltejs/kit';
import { getPublicLevelsUseCase } from '$dependencies/course.dependency';
import { srsRepository } from '$dependencies/srs.dependency';
import type { SrsSummary } from '$features/srs/domain/entities/srs.entity';
import type { LayoutServerLoad } from './$types';

export const load: LayoutServerLoad = async ({ locals }) => {
	if (!locals.session || !locals.user) {
		redirect(303, '/signin');
	}

	const [srsSummary, publicLevels] = await Promise.all([
		srsRepository.getSummary().catch((): SrsSummary | null => null),
		getPublicLevelsUseCase.exec().catch(() => [])
	]);

	const activeLevels = [...publicLevels]
		.sort((a, b) => (a.order_index ?? 0) - (b.order_index ?? 0))
		.map((level) => level.code.trim().toUpperCase())
		.filter((code, index, list) => code.length > 0 && list.indexOf(code) === index);

	return {
		user: locals.user,
		srsSummary,
		activeLevels
	};
};
