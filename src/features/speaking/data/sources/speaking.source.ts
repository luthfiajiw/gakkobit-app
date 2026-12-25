import { createApiClient } from '$lib/http/api-client';
import {
	defaultPaginationMeta,
	type PaginatedResult,
	type PaginationMeta
} from '$lib/models/pagination.model';
import {
	SpeakingApiError,
	type RecordSpeakingResultData,
	type RecordSpeakingResultPayload,
	type ShadowingItem,
	type ShadowingListQuery,
	type SpeakingAssessmentTokenData,
	type SpeakingQuotaInfo
} from '../../domain/entities/speaking.entity';

interface ApiPayload<T> {
	success?: boolean;
	data: T;
	meta?: PaginationMeta;
	error?: string;
	message?: string;
	field_errors?: Record<string, string>;
}

export class SpeakingSource {
	private readonly client: ReturnType<typeof createApiClient>;

	constructor(fetcher: typeof fetch) {
		this.client = createApiClient(fetcher, {
			credentials: 'same-origin',
			cache: 'no-store',
			defaultErrorMessage: 'Operasi latihan pelafalan gagal. Silakan coba lagi.',
			networkErrorMessage: 'Gagal terhubung ke server.',
			createError: (status, message, payload) =>
				new SpeakingApiError(status, message, payload.field_errors ?? {}),
			isHandledError: (cause) => cause instanceof SpeakingApiError
		});
	}

	private request<T>(path: string, options: RequestInit = {}): Promise<ApiPayload<T>> {
		return this.client<ApiPayload<T>>(path, options);
	}

	async getQuota(): Promise<SpeakingQuotaInfo> {
		return (await this.request<SpeakingQuotaInfo>('/api/v1/speaking/quota')).data;
	}

	async issueAssessmentToken(): Promise<SpeakingAssessmentTokenData> {
		return (
			await this.request<SpeakingAssessmentTokenData>('/api/v1/speaking/assessment-token', {
				method: 'POST'
			})
		).data;
	}

	async recordResult(payload: RecordSpeakingResultPayload): Promise<RecordSpeakingResultData> {
		return (
			await this.request<RecordSpeakingResultData>('/api/v1/speaking/results', {
				method: 'POST',
				body: JSON.stringify(payload)
			})
		).data;
	}

	async listShadowing(query: ShadowingListQuery = {}): Promise<PaginatedResult<ShadowingItem>> {
		const params = new URLSearchParams();
		if (query.level) params.set('level', query.level);
		if (query.source) params.set('source', query.source);
		if (query.search) params.set('search', query.search);
		if (query.page) params.set('page', String(query.page));
		if (query.limit) params.set('limit', String(query.limit));
		const qs = params.toString();
		const payload = await this.request<ShadowingItem[]>(
			`/api/v1/speaking/shadowing${qs ? `?${qs}` : ''}`
		);
		const items = payload.data ?? [];
		return {
			items,
			meta: payload.meta ?? defaultPaginationMeta(items.length, query.limit ?? 10, query.page ?? 1)
		};
	}
}
