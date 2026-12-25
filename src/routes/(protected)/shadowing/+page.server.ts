import { redirect } from '@sveltejs/kit';
import {
	getSpeakingQuotaUseCase,
	listShadowingItemsUseCase
} from '$dependencies/speaking.dependency';
import {
	isSpeakingSourceType,
	SpeakingApiError
} from '$features/speaking/domain/entities/speaking.entity';
import type { SpeakingSourceFilter } from '$features/speaking/presentation/models/shadowing-practice.model';
import { defaultPaginationMeta, parsePaginationParams } from '$lib/models/pagination.model';
import type { PageServerLoad } from './$types';

export const load: PageServerLoad = async (event) => {
	const { activeLevels } = await event.parent();
	const rawLevel = event.url.searchParams.get('level');
	const normalizedLevel = rawLevel ? rawLevel.trim().toUpperCase() : null;

	if (normalizedLevel !== null && !activeLevels.includes(normalizedLevel)) {
		const nextUrl = new URL(event.url);
		nextUrl.searchParams.delete('level');
		nextUrl.searchParams.delete('page');
		redirect(303, `${nextUrl.pathname}${nextUrl.search}`);
	}

	const selectedLevel = normalizedLevel ?? 'all';

	const rawSource = event.url.searchParams.get('source');
	const selectedSource: SpeakingSourceFilter = isSpeakingSourceType(rawSource) ? rawSource : 'all';

	const pagination = parsePaginationParams(event.url);
	const limit = event.url.searchParams.has('limit') ? pagination.limit : 12;

	if (activeLevels.length === 0) {
		return {
			items: [],
			meta: defaultPaginationMeta(0, limit, pagination.page),
			quota: null,
			selectedLevel,
			selectedSource,
			loadError: null
		};
	}

	try {
		const [deck, quota] = await Promise.all([
			listShadowingItemsUseCase.exec({
				level: selectedLevel === 'all' ? undefined : selectedLevel,
				source: selectedSource,
				page: pagination.page,
				limit
			}),
			getSpeakingQuotaUseCase.exec()
		]);
		return {
			items: deck.items,
			meta: deck.meta,
			quota,
			selectedLevel,
			selectedSource,
			loadError: null
		};
	} catch (cause) {
		if (cause instanceof SpeakingApiError && cause.status === 401) {
			redirect(303, '/signin');
		}
		return {
			items: [],
			meta: defaultPaginationMeta(0, limit, pagination.page),
			quota: null,
			selectedLevel,
			selectedSource,
			loadError:
				cause instanceof Error
					? cause.message
					: 'Gagal memuat daftar shadowing. Silakan coba lagi.'
		};
	}
};
