import { redirect } from '@sveltejs/kit';
import {
	listGrammarTopicsUseCase
} from '$dependencies/grammar.dependency';
import type { GrammarTopicSummary } from '$features/grammar/domain/entities/grammar.entity';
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

	let topics: GrammarTopicSummary[] = [];
	let loadError: string | null = null;

	if (selectedLevel) {
		try {
			topics = await listGrammarTopicsUseCase.exec({
				level: selectedLevel,
				search: search || undefined
			});
		} catch {
			loadError = 'Gagal memuat daftar bab tata bahasa. Silakan muat ulang halaman.';
		}
	}

	return {
		topics,
		selectedLevel,
		initialSearch: search,
		loadError
	};
};
