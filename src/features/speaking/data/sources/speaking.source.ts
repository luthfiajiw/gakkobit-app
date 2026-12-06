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
	constructor(private readonly fetcher: typeof fetch) {}

	private async request<T>(path: string, options: RequestInit = {}): Promise<ApiPayload<T>> {
		try {
			const headers = new Headers(options.headers);
			headers.set('Accept', 'application/json');
			if (typeof options.body === 'string' && !headers.has('Content-Type')) {
				headers.set('Content-Type', 'application/json');
			}
			const response = await this.fetcher(path, {
				...options,
				headers,
				credentials: 'same-origin',
				cache: 'no-store'
			});
			const payload = (await response.json().catch(() => ({}))) as ApiPayload<T>;
			if (!response.ok) {
				throw new SpeakingApiError(
					response.status,
					payload?.error || payload?.message || 'Operasi latihan pelafalan gagal. Silakan coba lagi.',
					payload?.field_errors ?? {}
				);
			}
			return payload;
		} catch (cause) {
			if (cause instanceof SpeakingApiError) throw cause;
			throw new SpeakingApiError(502, 'Gagal terhubung ke server.');
		}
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
