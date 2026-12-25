import { redirect } from '@sveltejs/kit';
import { env } from '$env/dynamic/private';
import { getPublicLevelsUseCase } from '$dependencies/course.dependency';
import {
	getSrsSummaryUseCase
} from '$dependencies/srs.dependency';
import { resolveSafeRedirectPath } from '$features/auth/presentation/models/auth-redirect';
import type { SrsSummary } from '$features/srs/domain/entities/srs.entity';
import { SIDEBAR_OPEN_COOKIE } from '$lib/components/ui/sidebar/constants.js';
import type { LayoutServerLoad } from './$types';

function redirectToSignIn(url: URL): never {
	const safeTarget = resolveSafeRedirectPath(`${url.pathname}${url.search}`);
	redirect(303, safeTarget ? `/signin?redirectTo=${encodeURIComponent(safeTarget)}` : '/signin');
}

export const load: LayoutServerLoad = async ({ cookies, locals, url }) => {
	if (!locals.session || !locals.user) {
		redirectToSignIn(url);
	}

	const [srsSummary, publicLevels] = await Promise.all([
		getSrsSummaryUseCase.exec().catch((): SrsSummary | null => null),
		getPublicLevelsUseCase.exec().catch(() => [])
	]);

	// An expired access token whose refresh token is invalid clears locals inside handleFetch.
	// Re-check after upstream calls so a revoked session never renders the protected shell with user: null.
	if (!locals.session || !locals.user) {
		redirectToSignIn(url);
	}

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
