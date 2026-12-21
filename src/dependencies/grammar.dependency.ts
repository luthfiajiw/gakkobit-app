import { requestFetch } from '#request-fetch';
import { GrammarSource } from '$features/grammar/data/sources/grammar.source';
import { GrammarRepositoryImpl } from '$features/grammar/data/repositories/grammar.repository.impl';
import type {
	GrammarAdminRepository,
	GrammarRepository
} from '$features/grammar/domain/repositories/grammar.repository';

const repository = new GrammarRepositoryImpl(new GrammarSource(requestFetch));

export const grammarRepository: GrammarRepository = repository;
export const grammarAdminRepository: GrammarAdminRepository = repository;

export async function searchGrammarAdminTopics(search: string) {
	const { items } = await grammarAdminRepository.listAdminTopics({ search, page: 1, limit: 20 });
	return items.map(({ id, level, title }) => ({ value: id, label: `[${level}] ${title}` }));
}
