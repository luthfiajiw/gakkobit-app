import { redirect } from '@sveltejs/kit';
import { env } from '$env/dynamic/private';
import { getPublicLevelsUseCase } from '$dependencies/course.dependency';
import { srsRepository } from '$dependencies/srs.dependency';
import type { SrsSummary } from '$features/srs/domain/entities/srs.entity';
import { SIDEBAR_OPEN_COOKIE } from '$lib/components/ui/sidebar/constants.js';
import type { LayoutServerLoad } from './$types';

export const load: LayoutServerLoad = async ({ cookies, locals }) => {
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
		pathEnabled: env.LEARNING_PATH_ENABLED !== 'false',
		celebrate: env.LEARNING_PATH_CELEBRATIONS_ENABLED !== 'false',
		user: locals.user,
		sidebarOpen: cookies.get(SIDEBAR_OPEN_COOKIE) === 'true',
		srsSummary,
		activeLevels
	};
};
