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
