import { requestFetch } from '#request-fetch';
import { ContentAiRepositoryImpl } from '$features/content-ai/data/repositories/content-ai.repository.impl';
import {
	DeleteAiJobUseCase,
	EnqueueAiGenerationUseCase,
	GetAiJobUseCase,
	GetAiUsageUseCase,
	ListAiJobsUseCase,
	ReviewAiContentUseCase
} from '$features/content-ai/domain/usecases/content-ai.usecase';

const contentAiRepository = new ContentAiRepositoryImpl(requestFetch);

export const listAiJobsUseCase = new ListAiJobsUseCase(contentAiRepository);
export const getAiJobUseCase = new GetAiJobUseCase(contentAiRepository);
export const getAiUsageUseCase = new GetAiUsageUseCase(contentAiRepository);
export const deleteAiJobUseCase = new DeleteAiJobUseCase(contentAiRepository);
export const enqueueAiGenerationUseCase = new EnqueueAiGenerationUseCase(contentAiRepository);
export const reviewAiContentUseCase = new ReviewAiContentUseCase(contentAiRepository);
