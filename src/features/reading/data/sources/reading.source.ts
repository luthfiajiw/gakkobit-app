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
				throw new ReadingApiError(
					response.status,
					payload?.error || payload?.message || 'Operasi bacaan dokkai gagal. Silakan coba lagi.',
					payload?.field_errors ?? {}
				);
			}
			return payload;
		} catch (cause) {
			if (cause instanceof ReadingApiError) throw cause;
			throw new ReadingApiError(502, 'Gagal terhubung ke server.');
		}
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
