import {
	KotobaError,
	type KotobaMediaKind,
	type KotobaMediaRecord,
	type KotobaTopicInput,
	type KotobaTopicRecord
} from '../../domain/entities/kotoba-api.entity';
import type { KotobaRepository } from '../../domain/repositories/kotoba.repository';
import { createApiClient } from '$lib/http/api-client';
import {
	defaultPaginationMeta,
	type PaginatedResult,
	type PaginationMeta,
	type PaginationQueryOptions
} from '$lib/models/pagination.model';

export class KotobaRepositoryImpl implements KotobaRepository {
	private readonly client: ReturnType<typeof createApiClient>;

	constructor(fetcher: typeof fetch) {
		this.client = createApiClient(fetcher, {
			basePath: '/api/v1/',
			credentials: 'same-origin',
			cache: 'no-store',
			defaultErrorMessage: 'Operasi Kotoba gagal. Silakan coba lagi.',
			networkErrorMessage: 'Gagal terhubung ke server. Silakan coba lagi.',
			requireSuccessFlag: true,
			invalidResponseMessage: 'Respons server Kotoba tidak valid.',
			createError: (status, message, payload) =>
				new KotobaError(status, message, payload.field_errors ?? {}),
			isHandledError: (cause) => cause instanceof KotobaError
		});
	}

	private async request<T>(path: string, options: RequestInit = {}): Promise<T> {
		const res = await this.requestWithMeta<T>(path, options);
		return res.data;
	}

	private async requestWithMeta<T>(
		path: string,
		options: RequestInit = {}
	): Promise<{ data: T; meta?: PaginationMeta }> {
		const result = await this.client<{ success: boolean; data: T; meta?: PaginationMeta }>(
			path,
			options
		);
		return { data: result.data, meta: result.meta };
	}

	async listPaginated(
		admin: boolean,
		options?: PaginationQueryOptions & {
			level?: string;
			category?: string;
			status?: string;
			sort?: string;
		}
	): Promise<PaginatedResult<KotobaTopicRecord>> {
		const searchParams = new URLSearchParams();
		if (options?.page) searchParams.set('page', String(options.page));
		if (options?.limit) searchParams.set('limit', String(options.limit));
		if (options?.search) searchParams.set('search', options.search);
		if (options?.level && options.level !== 'all') searchParams.set('level', options.level);
		if (options?.category && options.category !== 'all') {
			searchParams.set('category', options.category);
		}
		if (options?.status && options.status !== 'all') searchParams.set('status', options.status);
		if (options?.sort) searchParams.set('sort', options.sort);
		const qs = searchParams.toString();
		const path = `${admin ? 'admin/' : ''}kotoba/topics${qs ? `?${qs}` : ''}`;
		const { data, meta } = await this.requestWithMeta<KotobaTopicRecord[]>(path);
		return {
			items: data ?? [],
			meta: meta ?? defaultPaginationMeta(data?.length ?? 0, options?.limit, options?.page)
		};
	}

	async list(admin: boolean): Promise<KotobaTopicRecord[]> {
		const result = await this.listPaginated(admin);
		return result.items;
	}

	detail(id: string, admin: boolean) {
		return this.request<KotobaTopicRecord>(
			`${admin ? 'admin/' : ''}kotoba/topics/${encodeURIComponent(id)}`
		);
	}
	save(id: string | null, input: KotobaTopicInput) {
		return this.request<KotobaTopicRecord>(
			`admin/kotoba/topics${id ? `/${encodeURIComponent(id)}` : ''}`,
			{ method: id ? 'PUT' : 'POST', body: JSON.stringify(input) }
		);
	}
	async remove(id: string) {
		await this.request<void>(`admin/kotoba/topics/${encodeURIComponent(id)}`, { method: 'DELETE' });
	}
	upload(kind: KotobaMediaKind, file: File) {
		const form = new FormData();
		form.set('kind', kind);
		// Browsers may omit MIME on otherwise valid files; the API also validates bytes.
		const mime = /\.png$/i.test(file.name) ? 'image/png' : 'image/jpeg';
		form.set('file', new File([file], file.name, { type: mime }));
		return this.request<KotobaMediaRecord>('admin/kotoba/media', { method: 'POST', body: form });
	}
}
