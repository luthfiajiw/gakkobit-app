import { redirect } from '@sveltejs/kit';
import { resolve } from '$app/paths';
import {
	listKotobaTopicsPaginatedUseCase
} from '$dependencies/kotoba.dependency';
import {
	kotobaCategories,
	type KotobaCategory,
	type KotobaTopic
} from '$features/kotoba/domain/entities/kotoba.entity';
import { KotobaError } from '$features/kotoba/domain/entities/kotoba-api.entity';
import { topicSummary } from '$features/kotoba/presentation/models/kotoba-api.model';
import {
	defaultPaginationMeta,
	parsePaginationParams,
	type PaginationMeta
} from '$lib/models/pagination.model';
import type { PageServerLoad } from './$types';

export type KotobaSort = 'newest' | 'title' | 'vocabulary';
const KOTOBA_SORTS: readonly KotobaSort[] = ['newest', 'title', 'vocabulary'];

function resolveCategory(raw: string | null): KotobaCategory | 'all' {
	const trimmed = (raw ?? '').trim();
	return (kotobaCategories as readonly string[]).includes(trimmed)
		? (trimmed as KotobaCategory)
		: 'all';
}

function resolveSort(raw: string | null): KotobaSort {
	const trimmed = (raw ?? '').trim();
	return (KOTOBA_SORTS as readonly string[]).includes(trimmed) ? (trimmed as KotobaSort) : 'newest';
}

export const load: PageServerLoad = async ({ depends, url, parent }) => {
	depends('kotoba:topics');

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
	const selectedCategory = resolveCategory(url.searchParams.get('category'));
	const selectedSort = resolveSort(url.searchParams.get('sort'));
	const pagination = parsePaginationParams(url);
	const limit = url.searchParams.has('limit') ? (pagination.limit ?? 12) : 12;
	const page = pagination.page ?? 1;
	const search = (pagination.search ?? '').trim();

	let topics: KotobaTopic[] = [];
	let meta: PaginationMeta = defaultPaginationMeta(0, limit, page);
	let loadError: string | null = null;

	if (selectedLevel) {
		try {
			const res = await listKotobaTopicsPaginatedUseCase.exec(false, {
				level: selectedLevel,
				category: selectedCategory === 'all' ? undefined : selectedCategory,
				search: search || undefined,
				sort: selectedSort,
				page,
				limit
			});
			topics = res.items.map(topicSummary);
			meta = res.meta;
		} catch (cause) {
			if (cause instanceof KotobaError) {
				if (cause.status === 401) redirect(303, resolve('/signin'));
				if (cause.status === 403) redirect(303, resolve('/dashboard'));
				loadError = cause.message;
			} else {
				loadError = 'Gagal memuat daftar topik kotoba. Silakan muat ulang halaman.';
			}
		}
	}

	return {
		topics,
		meta,
		selectedLevel,
		selectedCategory,
		selectedSort,
		initialSearch: search,
		loadError
	};
};
