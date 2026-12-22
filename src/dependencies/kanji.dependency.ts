import { requestFetch } from '#request-fetch';
import { requestGeneration } from '$lib/http/ai-generation';
import type { KanjiManualExampleInput } from '$features/kanji/domain/entities/kanji.entity';
import { KanjiSource } from '$features/kanji/data/sources/kanji.source';
import { KanjiRepositoryImpl } from '$features/kanji/data/repositories/kanji.repository.impl';
import type {
	KanjiAdminRepository,
	KanjiRepository
} from '$features/kanji/domain/repositories/kanji.repository';

const repository = new KanjiRepositoryImpl(new KanjiSource(requestFetch));

export const kanjiRepository: KanjiRepository = repository;
export const kanjiAdminRepository: KanjiAdminRepository = repository;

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
