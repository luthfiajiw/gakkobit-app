import { requestFetch } from '#request-fetch';
import { requestGeneration } from '$lib/http/ai-generation';
import type {
	ReadingGenerationRequest,
	ReadingGenerationResult
} from '$features/reading/domain/entities/reading-ai.entity';
import { ReadingSource } from '$features/reading/data/sources/reading.source';
import { ReadingRepositoryImpl } from '$features/reading/data/repositories/reading.repository.impl';
import type {
	ReadingAdminRepository,
	ReadingRepository
} from '$features/reading/domain/repositories/reading.repository';

const repository = new ReadingRepositoryImpl(new ReadingSource(requestFetch));

export const readingRepository: ReadingRepository = repository;
export const readingAdminRepository: ReadingAdminRepository = repository;

export const generateReading = (input: ReadingGenerationRequest, signal: AbortSignal) =>
	requestGeneration<ReadingGenerationResult>(
		requestFetch,
		'/api/v1/admin/readings/ai/generate',
		input,
		signal
	);
