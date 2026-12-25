import { requestFetch } from '#request-fetch';
import { requestGeneration } from '$lib/http/ai-generation';
import type {
	ReadingGenerationRequest,
	ReadingGenerationResult
} from '$features/reading/domain/entities/reading-ai.entity';
import { ReadingSource } from '$features/reading/data/sources/reading.source';
import { ReadingRepositoryImpl } from '$features/reading/data/repositories/reading.repository.impl';
import {
	CreateReadingAdminUseCase,
	DeleteReadingAdminUseCase,
	GetReadingAdminDetailUseCase,
	GetReadingDetailUseCase,
	ListReadingAdminUseCase,
	ListReadingsUseCase,
	PreviewReadingAdminUseCase,
	UpdateReadingAdminUseCase
} from '$features/reading/domain/usecases/reading.usecase';

const repository = new ReadingRepositoryImpl(new ReadingSource(requestFetch));

export const listReadingsUseCase = new ListReadingsUseCase(repository);
export const getReadingDetailUseCase = new GetReadingDetailUseCase(repository);

export const listReadingAdminUseCase = new ListReadingAdminUseCase(repository);
export const getReadingAdminDetailUseCase = new GetReadingAdminDetailUseCase(repository);
export const previewReadingAdminUseCase = new PreviewReadingAdminUseCase(repository);
export const createReadingAdminUseCase = new CreateReadingAdminUseCase(repository);
export const updateReadingAdminUseCase = new UpdateReadingAdminUseCase(repository);
export const deleteReadingAdminUseCase = new DeleteReadingAdminUseCase(repository);

export const generateReading = (input: ReadingGenerationRequest, signal: AbortSignal) =>
	requestGeneration<ReadingGenerationResult>(
		requestFetch,
		'/api/v1/admin/readings/ai/generate',
		input,
		signal
	);
