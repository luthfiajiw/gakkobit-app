import { requestFetch } from '#request-fetch';
import { requestGeneration } from '$lib/http/ai-generation';
import type { GrammarExamplePayload } from '$features/grammar/domain/entities/grammar.entity';
import { GrammarSource } from '$features/grammar/data/sources/grammar.source';
import { GrammarRepositoryImpl } from '$features/grammar/data/repositories/grammar.repository.impl';
import {
	CreateGrammarAdminPointUseCase,
	CreateGrammarAdminTopicUseCase,
	DeleteGrammarAdminPointUseCase,
	DeleteGrammarAdminTopicUseCase,
	GetGrammarAdminPointUseCase,
	GetGrammarAdminTopicUseCase,
	GetGrammarPointDetailUseCase,
	GetGrammarTopicDetailUseCase,
	ListGrammarAdminPointsUseCase,
	ListGrammarAdminTopicsUseCase,
	ListGrammarPointsUseCase,
	ListGrammarTopicsUseCase,
	UpdateGrammarAdminPointUseCase,
	UpdateGrammarAdminTopicUseCase
} from '$features/grammar/domain/usecases/grammar.usecase';

const repository = new GrammarRepositoryImpl(new GrammarSource(requestFetch));

export const listGrammarTopicsUseCase = new ListGrammarTopicsUseCase(repository);
export const getGrammarTopicDetailUseCase = new GetGrammarTopicDetailUseCase(repository);
export const listGrammarPointsUseCase = new ListGrammarPointsUseCase(repository);
export const getGrammarPointDetailUseCase = new GetGrammarPointDetailUseCase(repository);

export const listGrammarAdminTopicsUseCase = new ListGrammarAdminTopicsUseCase(repository);
export const getGrammarAdminTopicUseCase = new GetGrammarAdminTopicUseCase(repository);
export const createGrammarAdminTopicUseCase = new CreateGrammarAdminTopicUseCase(repository);
export const updateGrammarAdminTopicUseCase = new UpdateGrammarAdminTopicUseCase(repository);
export const deleteGrammarAdminTopicUseCase = new DeleteGrammarAdminTopicUseCase(repository);
export const listGrammarAdminPointsUseCase = new ListGrammarAdminPointsUseCase(repository);
export const getGrammarAdminPointUseCase = new GetGrammarAdminPointUseCase(repository);
export const createGrammarAdminPointUseCase = new CreateGrammarAdminPointUseCase(repository);
export const updateGrammarAdminPointUseCase = new UpdateGrammarAdminPointUseCase(repository);
export const deleteGrammarAdminPointUseCase = new DeleteGrammarAdminPointUseCase(repository);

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
	const { items } = await listGrammarAdminTopicsUseCase.exec({ search, page: 1, limit: 20 });
	return items.map(({ id, level, title }) => ({ value: id, label: `[${level}] ${title}` }));
}
