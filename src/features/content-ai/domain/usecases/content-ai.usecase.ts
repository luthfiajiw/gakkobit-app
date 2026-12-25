import type { Generation } from '$lib/http/ai-generation';
import type { AIJob, AIReview, AIUsage, GenerationFeature } from '../entities/content-ai.entity';
import type { ContentAiRepository } from '../repositories/content-ai.repository';

export class ListAiJobsUseCase {
	constructor(private readonly repository: ContentAiRepository) {}
	exec(signal?: AbortSignal): Promise<AIJob[]> {
		return this.repository.listJobs(signal);
	}
}

export class GetAiJobUseCase {
	constructor(private readonly repository: ContentAiRepository) {}
	exec<Request = object, Result = unknown>(
		id: string,
		signal?: AbortSignal
	): Promise<AIJob<Request, Result>> {
		return this.repository.getJob<Request, Result>(id, signal);
	}
}

export class GetAiUsageUseCase {
	constructor(private readonly repository: ContentAiRepository) {}
	exec(days: number, signal?: AbortSignal): Promise<AIUsage[]> {
		return this.repository.getUsage(days, signal);
	}
}

export class DeleteAiJobUseCase {
	constructor(private readonly repository: ContentAiRepository) {}
	exec(id: string): Promise<void> {
		return this.repository.deleteJob(id);
	}
}

export class EnqueueAiGenerationUseCase {
	constructor(private readonly repository: ContentAiRepository) {}
	exec(
		feature: GenerationFeature,
		request: object,
		signal: AbortSignal
	): Promise<Generation<AIJob>> {
		return this.repository.enqueueGeneration(feature, request, signal);
	}
}

export class ReviewAiContentUseCase {
	constructor(private readonly repository: ContentAiRepository) {}
	exec(
		level: string,
		feature: string,
		content: string,
		signal: AbortSignal
	): Promise<Generation<AIReview>> {
		return this.repository.reviewContent(level, feature, content, signal);
	}
}
