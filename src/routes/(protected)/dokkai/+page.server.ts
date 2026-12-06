import { readingRepository } from '$dependencies/reading.dependency';
import {
	READING_LEVELS,
	type ReadingLevel,
	type ReadingSummary
} from '$features/reading/domain/entities/reading.entity';
import { defaultPaginationMeta, type PaginationMeta } from '$lib/models/pagination.model';
import type { PageServerLoad } from './$types';

function resolveLevel(raw: string | null): ReadingLevel {
	const upper = (raw ?? 'N5').trim().toUpperCase();
	return (READING_LEVELS as readonly string[]).includes(upper) ? (upper as ReadingLevel) : 'N5';
}

export const load: PageServerLoad = async ({ url }) => {
	const level = resolveLevel(url.searchParams.get('level'));
	const search = (url.searchParams.get('search') ?? '').trim();
	const rawPage = url.searchParams.get('page');
	const page = rawPage ? Math.max(1, parseInt(rawPage, 10) || 1) : 1;
	const limit = 12;

	let items: ReadingSummary[] = [];
	let meta: PaginationMeta = defaultPaginationMeta(0, limit, page);
	let loadError: string | null = null;

	try {
		const res = await readingRepository.list({
			level,
			search: search || undefined,
			page,
			limit
		});
		items = res.items;
		meta = res.meta;
	} catch {
		loadError = 'Gagal memuat daftar bacaan dokkai. Silakan muat ulang halaman.';
	}

	return {
		items,
		meta,
		selectedLevel: level,
		initialSearch: search,
		loadError
	};
};
