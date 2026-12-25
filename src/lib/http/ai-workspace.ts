import {
	deleteAiJobUseCase,
	enqueueAiGenerationUseCase,
	getAiJobUseCase,
	getAiUsageUseCase,
	listAiJobsUseCase,
	reviewAiContentUseCase
} from '$dependencies/content-ai.dependency';
import type {
	AIJob,
	AIReview,
	AIUsage,
	GenerationFeature
} from '$features/content-ai/domain/entities/content-ai.entity';

export type { AIJob, AIReview, AIUsage, GenerationFeature };

export const listAIJobs = (signal?: AbortSignal) => listAiJobsUseCase.exec(signal);
export const getAIJob = <Request, Result>(id: string, signal?: AbortSignal) =>
	getAiJobUseCase.exec<Request, Result>(id, signal);
export const getAIUsage = (days: number, signal?: AbortSignal) => getAiUsageUseCase.exec(days, signal);
export const deleteAIJob = (id: string) => deleteAiJobUseCase.exec(id);
export const enqueueGeneration = (
	feature: GenerationFeature,
	request: object,
	signal: AbortSignal
) => enqueueAiGenerationUseCase.exec(feature, request, signal);
export const reviewAIContent = (
	level: string,
	feature: string,
	content: string,
	signal: AbortSignal
) => reviewAiContentUseCase.exec(level, feature, content, signal);
