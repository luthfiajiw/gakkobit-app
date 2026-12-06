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
				throw new KanjiApiError(
					response.status,
					payload?.error || payload?.message || 'Operasi kanji gagal. Silakan coba lagi.',
					payload?.field_errors ?? {}
				);
			}
			return payload;
		} catch (cause) {
			if (cause instanceof KanjiApiError) throw cause;
			throw new KanjiApiError(502, 'Gagal terhubung ke server.');
		}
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
