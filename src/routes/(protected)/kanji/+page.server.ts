import { redirect } from '@sveltejs/kit';
import {
	listKanjiSetsUseCase,
	listKanjiUseCase
} from '$dependencies/kanji.dependency';
import type { KanjiSet, KanjiSummary } from '$features/kanji/domain/entities/kanji.entity';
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
	const limit = 24;

	let items: KanjiSummary[] = [];
	let meta: PaginationMeta = defaultPaginationMeta(0, limit, page);
	let sets: KanjiSet[] = [];
	let loadError: string | null = null;

	if (selectedLevel) {
		const [listResult, setsResult] = await Promise.allSettled([
			listKanjiUseCase.exec({ level: selectedLevel, search: search || undefined, page, limit }),
			listKanjiSetsUseCase.exec(selectedLevel)
		]);

		if (listResult.status === 'fulfilled') {
			items = listResult.value.items;
			meta = listResult.value.meta;
		} else {
			loadError = 'Gagal memuat daftar kanji. Silakan muat ulang halaman.';
		}

		if (setsResult.status === 'fulfilled') {
			sets = setsResult.value;
		} else if (!loadError) {
			loadError = 'Gagal memuat daftar set SRS kanji.';
		}
	}

	return {
		items,
		meta,
		sets,
		selectedLevel,
		initialSearch: search,
		loadError
	};
};
