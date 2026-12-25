import { requestFetch } from '#request-fetch';
import { requestGeneration } from '$lib/http/ai-generation';
import type {
	KotobaGenerationRequest,
	KotobaGenerationResult
} from '$features/kotoba/domain/entities/kotoba-ai.entity';
import { KotobaRepositoryImpl } from '$features/kotoba/data/repositories/kotoba.repository.impl';
import {
	DeleteKotobaTopicUseCase,
	GetKotobaTopicDetailUseCase,
	ListKotobaTopicsPaginatedUseCase,
	ListKotobaTopicsUseCase,
	SaveKotobaTopicUseCase,
	UploadKotobaMediaUseCase
} from '$features/kotoba/domain/usecases/kotoba.usecase';

export const generateKotoba = (input: KotobaGenerationRequest, signal: AbortSignal) =>
	requestGeneration<KotobaGenerationResult>(
		requestFetch,
		'/api/v1/admin/kotoba/ai/generate',
		input,
		signal
	);

const kotobaRepository = new KotobaRepositoryImpl(requestFetch);

export const listKotobaTopicsUseCase = new ListKotobaTopicsUseCase(kotobaRepository);
export const listKotobaTopicsPaginatedUseCase = new ListKotobaTopicsPaginatedUseCase(
	kotobaRepository
);
export const getKotobaTopicDetailUseCase = new GetKotobaTopicDetailUseCase(kotobaRepository);
export const saveKotobaTopicUseCase = new SaveKotobaTopicUseCase(kotobaRepository);
export const deleteKotobaTopicUseCase = new DeleteKotobaTopicUseCase(kotobaRepository);
export const uploadKotobaMediaUseCase = new UploadKotobaMediaUseCase(kotobaRepository);
