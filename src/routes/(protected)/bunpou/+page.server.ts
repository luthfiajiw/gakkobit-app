import { grammarRepository } from '$dependencies/grammar.dependency';
import {
	GRAMMAR_LEVELS,
	type GrammarLevel,
	type GrammarTopicSummary
} from '$features/grammar/domain/entities/grammar.entity';
import type { PageServerLoad } from './$types';

function resolveLevel(raw: string | null): GrammarLevel {
	const upper = (raw ?? 'N5').trim().toUpperCase();
	return (GRAMMAR_LEVELS as readonly string[]).includes(upper) ? (upper as GrammarLevel) : 'N5';
}

export const load: PageServerLoad = async ({ url }) => {
	const level = resolveLevel(url.searchParams.get('level'));
	const search = (url.searchParams.get('search') ?? '').trim();

	let topics: GrammarTopicSummary[] = [];
	let loadError: string | null = null;

	try {
		topics = await grammarRepository.listTopics({ level, search: search || undefined });
	} catch {
		loadError = 'Gagal memuat daftar bab tata bahasa. Silakan muat ulang halaman.';
	}

	return {
		topics,
		selectedLevel: level,
		initialSearch: search,
		loadError
	};
};
