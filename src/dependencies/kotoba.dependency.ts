import { requestFetch } from '#request-fetch';
import { requestGeneration } from '$lib/http/ai-generation';
import type {
	KotobaGenerationRequest,
	KotobaGenerationResult
} from '$features/kotoba/domain/entities/kotoba-ai.entity';
import { KotobaRepositoryImpl } from '$features/kotoba/data/repositories/kotoba.repository.impl';

export const generateKotoba = (input: KotobaGenerationRequest, signal: AbortSignal) =>
	requestGeneration<KotobaGenerationResult>(
		requestFetch,
		'/api/v1/admin/kotoba/ai/generate',
		input,
		signal
	);

export const kotobaRepository = new KotobaRepositoryImpl(requestFetch);
