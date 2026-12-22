import { requestFetch } from '#request-fetch';
import { requestGeneration } from '$lib/http/ai-generation';
import type { GrammarExamplePayload } from '$features/grammar/domain/entities/grammar.entity';
import { GrammarSource } from '$features/grammar/data/sources/grammar.source';
import { GrammarRepositoryImpl } from '$features/grammar/data/repositories/grammar.repository.impl';
import type {
	GrammarAdminRepository,
	GrammarRepository
} from '$features/grammar/domain/repositories/grammar.repository';

const repository = new GrammarRepositoryImpl(new GrammarSource(requestFetch));

export const grammarRepository: GrammarRepository = repository;
export const grammarAdminRepository: GrammarAdminRepository = repository;

export interface GrammarGenerationRequest {
	level: string;
	pattern: string;
	mode: 'full' | 'examples';
	count: number;
	source?: string;
	exclude: string[];
}

export interface GrammarGenerationResult {
	meaning_short: string;
	formula: string[];
	explanation_html: string;
	notes_html: string;
	examples: GrammarExamplePayload[];
}

export const generateGrammar = (input: GrammarGenerationRequest, signal: AbortSignal) =>
	requestGeneration<GrammarGenerationResult>(
		requestFetch,
		'/api/v1/admin/grammar/ai/generate',
		input,
		signal
	);

export async function searchGrammarAdminTopics(search: string) {
	const { items } = await grammarAdminRepository.listAdminTopics({ search, page: 1, limit: 20 });
	return items.map(({ id, level, title }) => ({ value: id, label: `[${level}] ${title}` }));
}
