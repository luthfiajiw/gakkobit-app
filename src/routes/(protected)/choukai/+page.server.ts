import { redirect } from '@sveltejs/kit';
import {
	listListeningSetsUseCase
} from '$dependencies/listening.dependency';
import {
	isListeningItemType,
	ListeningApiError,
	type ListeningItemType
} from '$features/listening/domain/entities/listening.entity';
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

	const rawType = event.url.searchParams.get('type');
	const selectedType: ListeningItemType | 'all' = isListeningItemType(rawType) ? rawType : 'all';

	const pagination = parsePaginationParams(event.url);
	const limit = event.url.searchParams.has('limit') ? pagination.limit : 12;

	if (activeLevels.length === 0) {
		return {
			items: [],
			meta: defaultPaginationMeta(0, limit ?? 12, pagination.page ?? 1),
			selectedLevel,
			selectedType,
			initialSearch: pagination.search ?? '',
			loadError: null
		};
	}

	try {
		const res = await listListeningSetsUseCase.exec({
			level: selectedLevel === 'all' ? undefined : selectedLevel,
			type: selectedType === 'all' ? undefined : selectedType,
			search: pagination.search || undefined,
			page: pagination.page,
			limit
		});
		return {
			items: res.items,
			meta: res.meta,
			selectedLevel,
			selectedType,
			initialSearch: pagination.search ?? '',
			loadError: null
		};
	} catch (cause) {
		if (cause instanceof ListeningApiError && cause.status === 401) {
			redirect(303, '/signin');
		}
		return {
			items: [],
			meta: defaultPaginationMeta(0, pagination.limit ?? 12, pagination.page ?? 1),
			selectedLevel,
			selectedType,
			initialSearch: pagination.search ?? '',
			loadError:
				cause instanceof Error ? cause.message : 'Gagal memuat daftar set choukai. Silakan coba lagi.'
		};
	}
};
