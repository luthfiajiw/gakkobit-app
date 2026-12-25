import { redirect } from '@sveltejs/kit';
import {
	listJlptMockPackagesUseCase
} from '$dependencies/jlpt.dependency';
import { isJlptLevel, JlptApiError } from '$features/jlpt/domain/entities/jlpt.entity';
import { defaultPaginationMeta, parsePaginationParams } from '$lib/models/pagination.model';
import type { PageServerLoad } from './$types';

export const load: PageServerLoad = async (event) => {
	const rawLevel = event.url.searchParams.get('level')?.trim().toUpperCase() ?? null;
	const selectedLevel = isJlptLevel(rawLevel) ? rawLevel : 'all';
	const pagination = parsePaginationParams(event.url);
	const limit = event.url.searchParams.has('limit') ? pagination.limit : 12;

	try {
		const res = await listJlptMockPackagesUseCase.exec({
			level: selectedLevel === 'all' ? undefined : selectedLevel,
			page: pagination.page,
			limit
		});
		return {
			items: res.items,
			meta: res.meta,
			selectedLevel,
			loadError: null
		};
	} catch (cause) {
		if (cause instanceof JlptApiError && cause.status === 401) {
			redirect(303, '/signin');
		}
		return {
			items: [],
			meta: defaultPaginationMeta(0, limit ?? 12, pagination.page ?? 1),
			selectedLevel,
			loadError:
				cause instanceof Error
					? cause.message
					: 'Gagal memuat katalog simulasi JLPT. Silakan coba lagi.'
		};
	}
};
