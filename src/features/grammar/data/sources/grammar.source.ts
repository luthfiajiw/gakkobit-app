import {
	defaultPaginationMeta,
	type PaginatedResult,
	type PaginationMeta
} from '$lib/models/pagination.model';
import {
	GrammarApiError,
	type AdminGrammarPointDetail,
	type AdminGrammarPointListQuery,
	type AdminGrammarPointSummary,
	type AdminGrammarTopic,
	type AdminGrammarTopicListQuery,
	type GrammarPointDetail,
	type GrammarPointListQuery,
	type GrammarPointPayload,
	type GrammarPointSummary,
	type GrammarTopicDetail,
	type GrammarTopicListQuery,
	type GrammarTopicPayload,
	type GrammarTopicSummary
} from '../../domain/entities/grammar.entity';

interface ApiPayload<T> {
	success?: boolean;
	data: T;
	meta?: PaginationMeta;
	error?: string;
	message?: string;
	field_errors?: Record<string, string>;
}

export class GrammarSource {
	constructor(private readonly fetcher: typeof fetch) {}

	private async request<T>(path: string, options: RequestInit = {}): Promise<ApiPayload<T>> {
		try {
			const response = await this.fetcher(path, {
				...options,
				headers: {
					Accept: 'application/json',
					'Content-Type': 'application/json',
					...Object.fromEntries(new Headers(options.headers))
				}
			});
			const payload = (await response.json().catch(() => ({}))) as ApiPayload<T>;
			if (!response.ok) {
				throw new GrammarApiError(
					response.status,
					payload?.error || payload?.message || 'Operasi tata bahasa gagal. Silakan coba lagi.',
					payload?.field_errors ?? {}
				);
			}
			return payload;
		} catch (cause) {
			if (cause instanceof GrammarApiError) throw cause;
			throw new GrammarApiError(502, 'Gagal terhubung ke server.');
		}
	}

	async listTopics(query: GrammarTopicListQuery = {}): Promise<GrammarTopicSummary[]> {
		const params = new URLSearchParams();
		if (query.level) params.set('level', query.level);
		if (query.search) params.set('search', query.search);
		const qs = params.toString();
		return (await this.request<GrammarTopicSummary[]>(`/api/v1/grammar/topics${qs ? `?${qs}` : ''}`))
			.data ?? [];
	}

	async getTopicDetail(id: string): Promise<GrammarTopicDetail> {
		return (
			await this.request<GrammarTopicDetail>(`/api/v1/grammar/topics/${encodeURIComponent(id)}`)
		).data;
	}

	async listPoints(
		query: GrammarPointListQuery = {}
	): Promise<PaginatedResult<GrammarPointSummary>> {
		const params = new URLSearchParams();
		if (query.level) params.set('level', query.level);
		if (query.topic_id) params.set('topic_id', query.topic_id);
		if (query.search) params.set('search', query.search);
		if (query.page) params.set('page', String(query.page));
		if (query.limit) params.set('limit', String(query.limit));
		const qs = params.toString();
		const payload = await this.request<GrammarPointSummary[]>(
			`/api/v1/grammar/points${qs ? `?${qs}` : ''}`
		);
		const items = payload.data ?? [];
		return {
			items,
			meta: payload.meta ?? defaultPaginationMeta(items.length, query.limit ?? 10, query.page ?? 1)
		};
	}

	async getPointDetail(id: string): Promise<GrammarPointDetail> {
		return (
			await this.request<GrammarPointDetail>(`/api/v1/grammar/points/${encodeURIComponent(id)}`)
		).data;
	}

	async listAdminTopics(
		query: AdminGrammarTopicListQuery = {}
	): Promise<PaginatedResult<AdminGrammarTopic>> {
		const params = new URLSearchParams();
		if (query.level) params.set('level', query.level);
		if (query.status) params.set('status', query.status);
		if (query.search) params.set('search', query.search);
		if (query.page) params.set('page', String(query.page));
		if (query.limit) params.set('limit', String(query.limit));
		const qs = params.toString();
		const payload = await this.request<AdminGrammarTopic[]>(
			`/api/v1/admin/grammar/topics${qs ? `?${qs}` : ''}`
		);
		const items = payload.data ?? [];
		return {
			items,
			meta: payload.meta ?? defaultPaginationMeta(items.length, query.limit ?? 10, query.page ?? 1)
		};
	}

	async getAdminTopic(id: string): Promise<AdminGrammarTopic> {
		return (
			await this.request<AdminGrammarTopic>(`/api/v1/admin/grammar/topics/${encodeURIComponent(id)}`)
		).data;
	}

	async createAdminTopic(payload: GrammarTopicPayload): Promise<AdminGrammarTopic> {
		return (
			await this.request<AdminGrammarTopic>('/api/v1/admin/grammar/topics', {
				method: 'POST',
				body: JSON.stringify(payload)
			})
		).data;
	}

	async updateAdminTopic(id: string, payload: GrammarTopicPayload): Promise<AdminGrammarTopic> {
		return (
			await this.request<AdminGrammarTopic>(
				`/api/v1/admin/grammar/topics/${encodeURIComponent(id)}`,
				{
					method: 'PUT',
					body: JSON.stringify(payload)
				}
			)
		).data;
	}

	async deleteAdminTopic(id: string): Promise<void> {
		await this.request(`/api/v1/admin/grammar/topics/${encodeURIComponent(id)}`, {
			method: 'DELETE'
		});
	}

	async listAdminPoints(
		query: AdminGrammarPointListQuery = {}
	): Promise<PaginatedResult<AdminGrammarPointSummary>> {
		const params = new URLSearchParams();
		if (query.level) params.set('level', query.level);
		if (query.topic_id) params.set('topic_id', query.topic_id);
		if (query.status) params.set('status', query.status);
		if (query.search) params.set('search', query.search);
		if (query.page) params.set('page', String(query.page));
		if (query.limit) params.set('limit', String(query.limit));
		const qs = params.toString();
		const payload = await this.request<AdminGrammarPointSummary[]>(
			`/api/v1/admin/grammar/points${qs ? `?${qs}` : ''}`
		);
		const items = payload.data ?? [];
		return {
			items,
			meta: payload.meta ?? defaultPaginationMeta(items.length, query.limit ?? 10, query.page ?? 1)
		};
	}

	async getAdminPoint(id: string): Promise<AdminGrammarPointDetail> {
		return (
			await this.request<AdminGrammarPointDetail>(
				`/api/v1/admin/grammar/points/${encodeURIComponent(id)}`
			)
		).data;
	}

	async createAdminPoint(payload: GrammarPointPayload): Promise<AdminGrammarPointDetail> {
		return (
			await this.request<AdminGrammarPointDetail>('/api/v1/admin/grammar/points', {
				method: 'POST',
				body: JSON.stringify(payload)
			})
		).data;
	}

	async updateAdminPoint(
		id: string,
		payload: GrammarPointPayload
	): Promise<AdminGrammarPointDetail> {
		return (
			await this.request<AdminGrammarPointDetail>(
				`/api/v1/admin/grammar/points/${encodeURIComponent(id)}`,
				{
					method: 'PUT',
					body: JSON.stringify(payload)
				}
			)
		).data;
	}

	async deleteAdminPoint(id: string): Promise<void> {
		await this.request(`/api/v1/admin/grammar/points/${encodeURIComponent(id)}`, {
			method: 'DELETE'
		});
	}
}
