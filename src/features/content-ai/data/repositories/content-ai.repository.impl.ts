import { createApiClient } from '$lib/http/api-client';
import { requestGeneration, type Generation } from '$lib/http/ai-generation';
import type {
	AIJob,
	AIReview,
	AIUsage,
	GenerationFeature
} from '../../domain/entities/content-ai.entity';
import type { ContentAiRepository } from '../../domain/repositories/content-ai.repository';

const generationEndpoints: Record<GenerationFeature, string> = {
	question: '/api/v1/admin/question-sets/ai/generate',
	kotoba: '/api/v1/admin/kotoba/ai/generate',
	reading: '/api/v1/admin/readings/ai/generate',
	grammar: '/api/v1/admin/grammar/ai/generate',
	listening: '/api/v1/admin/listening/ai/generate',
	kanji: '/api/v1/admin/kanji/ai/generate',
	jlpt: '/api/v1/admin/jlpt/questions/ai/generate'
};

export class ContentAiRepositoryImpl implements ContentAiRepository {
	private readonly client: ReturnType<typeof createApiClient>;

	constructor(private readonly fetcher: typeof fetch) {
		this.client = createApiClient(fetcher, {
			defaultErrorMessage: 'Data AI tidak dapat dimuat.',
			networkErrorMessage: 'Gagal terhubung ke server.',
			requireSuccessFlag: true,
			invalidResponseMessage: 'Data AI tidak dapat dimuat.'
		});
	}

	async listJobs(signal?: AbortSignal): Promise<AIJob[]> {
		const payload = await this.client<{ success: boolean; data: AIJob[] }>('/api/v1/admin/ai/jobs', {
			signal
		});
		return payload.data;
	}

	async getJob<Request = object, Result = unknown>(
		id: string,
		signal?: AbortSignal
	): Promise<AIJob<Request, Result>> {
		const payload = await this.client<{ success: boolean; data: AIJob<Request, Result> }>(
			`/api/v1/admin/ai/jobs/${encodeURIComponent(id)}`,
			{ signal }
		);
		return payload.data;
	}

	async getUsage(days: number, signal?: AbortSignal): Promise<AIUsage[]> {
		const payload = await this.client<{ success: boolean; data: AIUsage[] }>(
			`/api/v1/admin/ai/usage?days=${days}`,
			{ signal }
		);
		return payload.data;
	}

	async deleteJob(id: string): Promise<void> {
		const client = createApiClient(this.fetcher, {
			defaultErrorMessage: 'Pekerjaan tidak dapat dihapus.',
			networkErrorMessage: 'Gagal terhubung ke server.'
		});
		await client(`/api/v1/admin/ai/jobs/${encodeURIComponent(id)}`, { method: 'DELETE' });
	}

	enqueueGeneration(
		feature: GenerationFeature,
		request: object,
		signal: AbortSignal
	): Promise<Generation<AIJob>> {
		return requestGeneration<AIJob>(
			this.fetcher,
			`${generationEndpoints[feature]}?background=1`,
			request,
			signal
		);
	}

	reviewContent(
		level: string,
		feature: string,
		content: string,
		signal: AbortSignal
	): Promise<Generation<AIReview>> {
		return requestGeneration<AIReview>(
			this.fetcher,
			'/api/v1/admin/ai/review',
			{ level, feature, content },
			signal
		);
	}
}
