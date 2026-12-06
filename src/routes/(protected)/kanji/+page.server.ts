import { kanjiRepository } from '$dependencies/kanji.dependency';
import {
	KANJI_LEVELS,
	type KanjiLevel,
	type KanjiSet,
	type KanjiSummary
} from '$features/kanji/domain/entities/kanji.entity';
import { defaultPaginationMeta, type PaginationMeta } from '$lib/models/pagination.model';
import type { PageServerLoad } from './$types';

function resolveLevel(raw: string | null): KanjiLevel {
	const upper = (raw ?? 'N5').trim().toUpperCase();
	return (KANJI_LEVELS as readonly string[]).includes(upper) ? (upper as KanjiLevel) : 'N5';
}

export const load: PageServerLoad = async ({ url }) => {
	const level = resolveLevel(url.searchParams.get('level'));
	const search = (url.searchParams.get('search') ?? '').trim();
	const rawPage = url.searchParams.get('page');
	const page = rawPage ? Math.max(1, parseInt(rawPage, 10) || 1) : 1;
	const limit = 24;

	let items: KanjiSummary[] = [];
	let meta: PaginationMeta = defaultPaginationMeta(0, limit, page);
	let sets: KanjiSet[] = [];
	let loadError: string | null = null;

	const [listResult, setsResult] = await Promise.allSettled([
		kanjiRepository.list({ level, search: search || undefined, page, limit }),
		kanjiRepository.listSets(level)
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

	return {
		items,
		meta,
		sets,
		selectedLevel: level,
		initialSearch: search,
		loadError
	};
};
