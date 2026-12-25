import { createApiClient } from '$lib/http/api-client';
import {
	defaultPaginationMeta,
	type PaginatedResult,
	type PaginationMeta
} from '$lib/models/pagination.model';
import {
	ReadingApiError,
	type AdminReadingDetail,
	type AdminReadingListQuery,
	type AdminReadingSummary,
	type ReadingDetail,
	type ReadingListQuery,
	type ReadingPayload,
	type ReadingPreviewPayload,
	type ReadingPreviewResult,
	type ReadingSummary
} from '../../domain/entities/reading.entity';

interface ApiPayload<T> {
	success?: boolean;
	data: T;
	meta?: PaginationMeta;
	error?: string;
	message?: string;
	field_errors?: Record<string, string>;
}

export class ReadingSource {
	private readonly client: ReturnType<typeof createApiClient>;

	constructor(fetcher: typeof fetch) {
		this.client = createApiClient(fetcher, {
			defaultErrorMessage: 'Operasi bacaan dokkai gagal. Silakan coba lagi.',
			networkErrorMessage: 'Gagal terhubung ke server.',
			createError: (status, message, payload) =>
				new ReadingApiError(status, message, payload.field_errors ?? {}),
			isHandledError: (cause) => cause instanceof ReadingApiError
		});
	}

	private request<T>(path: string, options: RequestInit = {}): Promise<ApiPayload<T>> {
		return this.client<ApiPayload<T>>(path, options);
	}

	async list(query: ReadingListQuery = {}): Promise<PaginatedResult<ReadingSummary>> {
		const params = new URLSearchParams();
		if (query.level) params.set('level', query.level);
		if (query.search) params.set('search', query.search);
		if (query.page) params.set('page', String(query.page));
		if (query.limit) params.set('limit', String(query.limit));
		const qs = params.toString();
		const payload = await this.request<ReadingSummary[]>(`/api/v1/readings${qs ? `?${qs}` : ''}`);
		const items = payload.data ?? [];
		return {
			items,
			meta: payload.meta ?? defaultPaginationMeta(items.length, query.limit ?? 10, query.page ?? 1)
		};
	}

	async getDetail(id: string): Promise<ReadingDetail> {
		return (await this.request<ReadingDetail>(`/api/v1/readings/${encodeURIComponent(id)}`)).data;
	}

	async listAdmin(
		query: AdminReadingListQuery = {}
	): Promise<PaginatedResult<AdminReadingSummary>> {
		const params = new URLSearchParams();
		if (query.level) params.set('level', query.level);
		if (query.status) params.set('status', query.status);
		if (query.search) params.set('search', query.search);
		if (query.page) params.set('page', String(query.page));
		if (query.limit) params.set('limit', String(query.limit));
		const qs = params.toString();
		const payload = await this.request<AdminReadingSummary[]>(
			`/api/v1/admin/readings${qs ? `?${qs}` : ''}`
		);
		const items = payload.data ?? [];
		return {
			items,
			meta: payload.meta ?? defaultPaginationMeta(items.length, query.limit ?? 10, query.page ?? 1)
		};
	}

	async getAdminDetail(id: string): Promise<AdminReadingDetail> {
		return (
			await this.request<AdminReadingDetail>(`/api/v1/admin/readings/${encodeURIComponent(id)}`)
		).data;
	}

	async previewAdmin(payload: ReadingPreviewPayload): Promise<ReadingPreviewResult> {
		return (
			await this.request<ReadingPreviewResult>('/api/v1/admin/readings/preview', {
				method: 'POST',
				body: JSON.stringify(payload)
			})
		).data;
	}

	async createAdmin(payload: ReadingPayload): Promise<AdminReadingDetail> {
		return (
			await this.request<AdminReadingDetail>('/api/v1/admin/readings', {
				method: 'POST',
				body: JSON.stringify(payload)
			})
		).data;
	}

	async updateAdmin(id: string, payload: ReadingPayload): Promise<AdminReadingDetail> {
		return (
			await this.request<AdminReadingDetail>(`/api/v1/admin/readings/${encodeURIComponent(id)}`, {
				method: 'PUT',
				body: JSON.stringify(payload)
			})
		).data;
	}

	async deleteAdmin(id: string): Promise<void> {
		await this.request(`/api/v1/admin/readings/${encodeURIComponent(id)}`, {
			method: 'DELETE'
		});
	}
}
