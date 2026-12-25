import type { Generation } from '$lib/http/ai-generation';
import type { AIJob, AIReview, AIUsage, GenerationFeature } from '../entities/content-ai.entity';

export interface ContentAiRepository {
	listJobs(signal?: AbortSignal): Promise<AIJob[]>;
	getJob<Request = object, Result = unknown>(
		id: string,
		signal?: AbortSignal
	): Promise<AIJob<Request, Result>>;
	getUsage(days: number, signal?: AbortSignal): Promise<AIUsage[]>;
	deleteJob(id: string): Promise<void>;
	enqueueGeneration(
		feature: GenerationFeature,
		request: object,
		signal: AbortSignal
	): Promise<Generation<AIJob>>;
	reviewContent(
		level: string,
		feature: string,
		content: string,
		signal: AbortSignal
	): Promise<Generation<AIReview>>;
}
