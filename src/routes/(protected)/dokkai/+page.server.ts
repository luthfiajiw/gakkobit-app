import { redirect } from '@sveltejs/kit';
import {
	listReadingsUseCase
} from '$dependencies/reading.dependency';
import type { ReadingSummary } from '$features/reading/domain/entities/reading.entity';
import { defaultPaginationMeta, type PaginationMeta } from '$lib/models/pagination.model';
import type { PageServerLoad } from './$types';

export const load: PageServerLoad = async ({ url, parent }) => {
	const { activeLevels } = await parent();
	const rawLevel = url.searchParams.get('level');
	const normalizedLevel = rawLevel ? rawLevel.trim().toUpperCase() : null;

	if (activeLevels.length > 0 && normalizedLevel !== null && !activeLevels.includes(normalizedLevel)) {
		const nextUrl = new URL(url);
		nextUrl.searchParams.set('level', activeLevels[0]);
		nextUrl.searchParams.delete('page');
		redirect(303, `${nextUrl.pathname}${nextUrl.search}`);
	}

	const selectedLevel =
		activeLevels.length === 0 ? null : (normalizedLevel ?? activeLevels[0]);
	const search = (url.searchParams.get('search') ?? '').trim();
	const rawPage = url.searchParams.get('page');
	const page = rawPage ? Math.max(1, parseInt(rawPage, 10) || 1) : 1;
	const limit = 12;

	let items: ReadingSummary[] = [];
	let meta: PaginationMeta = defaultPaginationMeta(0, limit, page);
	let loadError: string | null = null;

	if (selectedLevel) {
		try {
			const res = await listReadingsUseCase.exec({
				level: selectedLevel,
				search: search || undefined,
				page,
				limit
			});
			items = res.items;
			meta = res.meta;
		} catch {
			loadError = 'Gagal memuat daftar bacaan dokkai. Silakan muat ulang halaman.';
		}
	}

	return {
		items,
		meta,
		selectedLevel,
		initialSearch: search,
		loadError
	};
};
