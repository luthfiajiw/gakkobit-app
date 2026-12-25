import { requestFetch } from '#request-fetch';
import { requestGeneration } from '$lib/http/ai-generation';
import type { KanjiManualExampleInput } from '$features/kanji/domain/entities/kanji.entity';
import { KanjiSource } from '$features/kanji/data/sources/kanji.source';
import { KanjiRepositoryImpl } from '$features/kanji/data/repositories/kanji.repository.impl';
import {
	GetKanjiAdminDetailUseCase,
	GetKanjiDetailUseCase,
	ListKanjiAdminRadicalsUseCase,
	ListKanjiAdminUseCase,
	ListKanjiSetsUseCase,
	ListKanjiUseCase,
	UpdateKanjiAdminRadicalUseCase,
	UpdateKanjiAdminUseCase
} from '$features/kanji/domain/usecases/kanji.usecase';

const repository = new KanjiRepositoryImpl(new KanjiSource(requestFetch));

export const listKanjiUseCase = new ListKanjiUseCase(repository);
export const listKanjiSetsUseCase = new ListKanjiSetsUseCase(repository);
export const getKanjiDetailUseCase = new GetKanjiDetailUseCase(repository);

export const listKanjiAdminUseCase = new ListKanjiAdminUseCase(repository);
export const getKanjiAdminDetailUseCase = new GetKanjiAdminDetailUseCase(repository);
export const updateKanjiAdminUseCase = new UpdateKanjiAdminUseCase(repository);
export const listKanjiAdminRadicalsUseCase = new ListKanjiAdminRadicalsUseCase(repository);
export const updateKanjiAdminRadicalUseCase = new UpdateKanjiAdminRadicalUseCase(repository);

export interface KanjiGenerationRequest {
	id: string;
	level: string;
	count: number;
	exclude: string[];
}

export interface KanjiGenerationResult {
	meanings_id: string[];
	examples: KanjiManualExampleInput[];
}

export const generateKanji = (input: KanjiGenerationRequest, signal: AbortSignal) =>
	requestGeneration<KanjiGenerationResult>(
		requestFetch,
		'/api/v1/admin/kanji/ai/generate',
		input,
		signal
	);
