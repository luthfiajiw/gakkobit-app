import { createApiClient } from '$lib/http/api-client';
import { defaultPaginationMeta, type PaginatedResult, type PaginationMeta } from '$lib/models/pagination.model';
import {
	KanjiApiError,
	type AdminKanjiDetail,
	type AdminKanjiListQuery,
	type AdminKanjiSummary,
	type KanjiDetail,
	type KanjiListQuery,
	type KanjiRadical,
	type KanjiSet,
	type KanjiSummary,
	type UpdateKanjiPayload,
	type UpdateKanjiRadicalPayload
} from '../../domain/entities/kanji.entity';

interface ApiPayload<T> {
	success?: boolean;
	data: T;
	meta?: PaginationMeta;
	error?: string;
	message?: string;
	field_errors?: Record<string, string>;
}

export class KanjiSource {
	private readonly client: ReturnType<typeof createApiClient>;

	constructor(fetcher: typeof fetch) {
		this.client = createApiClient(fetcher, {
			defaultErrorMessage: 'Operasi kanji gagal. Silakan coba lagi.',
			networkErrorMessage: 'Gagal terhubung ke server.',
			createError: (status, message, payload) =>
				new KanjiApiError(status, message, payload.field_errors ?? {}),
			isHandledError: (cause) => cause instanceof KanjiApiError
		});
	}

	private request<T>(path: string, options: RequestInit = {}): Promise<ApiPayload<T>> {
		return this.client<ApiPayload<T>>(path, options);
	}

	async list(query: KanjiListQuery = {}): Promise<PaginatedResult<KanjiSummary>> {
		const params = new URLSearchParams();
		if (query.level) params.set('level', query.level);
		if (query.search) params.set('search', query.search);
		if (query.page) params.set('page', String(query.page));
		if (query.limit) params.set('limit', String(query.limit));
		const qs = params.toString();
		const payload = await this.request<KanjiSummary[]>(`/api/v1/kanji${qs ? `?${qs}` : ''}`);
		const items = payload.data ?? [];
		return {
			items,
			meta: payload.meta ?? defaultPaginationMeta(items.length, query.limit ?? 20, query.page ?? 1)
		};
	}

	async listSets(level?: string): Promise<KanjiSet[]> {
		const qs = level ? `?level=${encodeURIComponent(level)}` : '';
		return (await this.request<KanjiSet[]>(`/api/v1/kanji/sets${qs}`)).data ?? [];
	}

	async getDetail(id: string): Promise<KanjiDetail> {
		return (await this.request<KanjiDetail>(`/api/v1/kanji/${encodeURIComponent(id)}`)).data;
	}

	async listAdmin(query: AdminKanjiListQuery = {}): Promise<PaginatedResult<AdminKanjiSummary>> {
		const params = new URLSearchParams();
		if (query.level) params.set('level', query.level);
		if (query.status) params.set('status', query.status);
		if (query.search) params.set('search', query.search);
		if (query.page) params.set('page', String(query.page));
		if (query.limit) params.set('limit', String(query.limit));
		const qs = params.toString();
		const payload = await this.request<AdminKanjiSummary[]>(
			`/api/v1/admin/kanji${qs ? `?${qs}` : ''}`
		);
		const items = payload.data ?? [];
		return {
			items,
			meta: payload.meta ?? defaultPaginationMeta(items.length, query.limit ?? 20, query.page ?? 1)
		};
	}

	async getAdminDetail(id: string): Promise<AdminKanjiDetail> {
		return (
			await this.request<AdminKanjiDetail>(`/api/v1/admin/kanji/${encodeURIComponent(id)}`)
		).data;
	}

	async updateAdmin(id: string, payload: UpdateKanjiPayload): Promise<AdminKanjiDetail> {
		return (
			await this.request<AdminKanjiDetail>(`/api/v1/admin/kanji/${encodeURIComponent(id)}`, {
				method: 'PUT',
				body: JSON.stringify(payload)
			})
		).data;
	}

	async listRadicals(): Promise<KanjiRadical[]> {
		return (await this.request<KanjiRadical[]>('/api/v1/admin/kanji/radicals')).data ?? [];
	}

	async updateRadical(id: number, payload: UpdateKanjiRadicalPayload): Promise<KanjiRadical> {
		return (
			await this.request<KanjiRadical>(`/api/v1/admin/kanji/radicals/${id}`, {
				method: 'PUT',
				body: JSON.stringify(payload)
			})
		).data;
	}
}
