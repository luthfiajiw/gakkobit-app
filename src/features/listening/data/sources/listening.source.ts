import {
	defaultPaginationMeta,
	type PaginatedResult,
	type PaginationMeta
} from '$lib/models/pagination.model';
import {
	ListeningApiError,
	type AdminListeningListQuery,
	type AdminListeningSetDetail,
	type AdminListeningSetSummary,
	type AnswerListeningItemPayload,
	type ListeningAttemptDetailData,
	type ListeningAttemptStartData,
	type ListeningListQuery,
	type ListeningMedia,
	type ListeningPracticeAnswerData,
	type ListeningRenderAudioData,
	type ListeningSetPayload,
	type ListeningSubmitAttemptData,
	type ListeningVoiceInfo,
	type StartListeningAttemptPayload,
	type StudentListeningSetOverview,
	type StudentListeningSetSummary,
	type SubmitListeningAttemptPayload
} from '../../domain/entities/listening.entity';

interface ApiPayload<T> {
	success?: boolean;
	data: T;
	meta?: PaginationMeta;
	error?: string;
	message?: string;
	field_errors?: Record<string, string>;
}

function inferImageMime(file: File): string {
	if (file.type === 'image/png' || file.type === 'image/jpeg' || file.type === 'image/webp') {
		return file.type;
	}
	if (/\.png$/i.test(file.name)) return 'image/png';
	if (/\.webp$/i.test(file.name)) return 'image/webp';
	return 'image/jpeg';
}

export class ListeningSource {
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
				throw new ListeningApiError(
					response.status,
					payload?.error || payload?.message || 'Operasi Choukai gagal. Silakan coba lagi.',
					payload?.field_errors ?? {}
				);
			}
			return payload;
		} catch (cause) {
			if (cause instanceof ListeningApiError) throw cause;
			throw new ListeningApiError(502, 'Gagal terhubung ke server.');
		}
	}

	async listSets(
		query: ListeningListQuery = {}
	): Promise<PaginatedResult<StudentListeningSetSummary>> {
		const params = new URLSearchParams();
		if (query.level) params.set('level', query.level);
		if (query.type) params.set('type', query.type);
		if (query.search) params.set('search', query.search);
		if (query.page) params.set('page', String(query.page));
		if (query.limit) params.set('limit', String(query.limit));
		const qs = params.toString();
		const payload = await this.request<StudentListeningSetSummary[]>(
			`/api/v1/listening/sets${qs ? `?${qs}` : ''}`
		);
		const items = payload.data ?? [];
		return {
			items,
			meta: payload.meta ?? defaultPaginationMeta(items.length, query.limit ?? 10, query.page ?? 1)
		};
	}

	async getSetOverview(id: string): Promise<StudentListeningSetOverview> {
		return (
			await this.request<StudentListeningSetOverview>(
				`/api/v1/listening/sets/${encodeURIComponent(id)}`
			)
		).data;
	}

	async startAttempt(
		setId: string,
		payload: StartListeningAttemptPayload
	): Promise<ListeningAttemptStartData> {
		return (
			await this.request<ListeningAttemptStartData>(
				`/api/v1/listening/sets/${encodeURIComponent(setId)}/attempts`,
				{
					method: 'POST',
					body: JSON.stringify(payload)
				}
			)
		).data;
	}

	async answerPracticeItem(
		attemptId: string,
		payload: AnswerListeningItemPayload
	): Promise<ListeningPracticeAnswerData> {
		return (
			await this.request<ListeningPracticeAnswerData>(
				`/api/v1/listening/attempts/${encodeURIComponent(attemptId)}/answer`,
				{
					method: 'POST',
					body: JSON.stringify(payload)
				}
			)
		).data;
	}

	async submitAttempt(
		attemptId: string,
		payload: SubmitListeningAttemptPayload
	): Promise<ListeningSubmitAttemptData> {
		return (
			await this.request<ListeningSubmitAttemptData>(
				`/api/v1/listening/attempts/${encodeURIComponent(attemptId)}/submit`,
				{
					method: 'POST',
					body: JSON.stringify(payload)
				}
			)
		).data;
	}

	async getAttemptDetail(attemptId: string): Promise<ListeningAttemptDetailData> {
		return (
			await this.request<ListeningAttemptDetailData>(
				`/api/v1/listening/attempts/${encodeURIComponent(attemptId)}`
			)
		).data;
	}

	async listVoices(): Promise<ListeningVoiceInfo[]> {
		return (await this.request<ListeningVoiceInfo[]>('/api/v1/admin/listening/voices')).data ?? [];
	}

	async uploadMedia(file: File): Promise<ListeningMedia> {
		const form = new FormData();
		const mime = inferImageMime(file);
		form.set('file', new File([file], file.name, { type: mime }));
		return (
			await this.request<ListeningMedia>('/api/v1/admin/listening/media', {
				method: 'POST',
				body: form
			})
		).data;
	}

	async listAdminSets(
		query: AdminListeningListQuery = {}
	): Promise<PaginatedResult<AdminListeningSetSummary>> {
		const params = new URLSearchParams();
		if (query.level) params.set('level', query.level);
		if (query.type) params.set('type', query.type);
		if (query.status) params.set('status', query.status);
		if (query.search) params.set('search', query.search);
		if (query.page) params.set('page', String(query.page));
		if (query.limit) params.set('limit', String(query.limit));
		const qs = params.toString();
		const payload = await this.request<AdminListeningSetSummary[]>(
			`/api/v1/admin/listening/sets${qs ? `?${qs}` : ''}`
		);
		const items = payload.data ?? [];
		return {
			items,
			meta: payload.meta ?? defaultPaginationMeta(items.length, query.limit ?? 10, query.page ?? 1)
		};
	}

	async getAdminSet(id: string): Promise<AdminListeningSetDetail> {
		return (
			await this.request<AdminListeningSetDetail>(
				`/api/v1/admin/listening/sets/${encodeURIComponent(id)}`
			)
		).data;
	}

	async createAdminSet(payload: ListeningSetPayload): Promise<AdminListeningSetDetail> {
		return (
			await this.request<AdminListeningSetDetail>('/api/v1/admin/listening/sets', {
				method: 'POST',
				body: JSON.stringify(payload)
			})
		).data;
	}

	async updateAdminSet(id: string, payload: ListeningSetPayload): Promise<AdminListeningSetDetail> {
		return (
			await this.request<AdminListeningSetDetail>(
				`/api/v1/admin/listening/sets/${encodeURIComponent(id)}`,
				{
					method: 'PUT',
					body: JSON.stringify(payload)
				}
			)
		).data;
	}

	async deleteAdminSet(id: string): Promise<void> {
		await this.request(`/api/v1/admin/listening/sets/${encodeURIComponent(id)}`, {
			method: 'DELETE'
		});
	}

	async renderAdminSetAudio(id: string): Promise<ListeningRenderAudioData> {
		return (
			await this.request<ListeningRenderAudioData>(
				`/api/v1/admin/listening/sets/${encodeURIComponent(id)}/render-audio`,
				{
					method: 'POST'
				}
			)
		).data;
	}
}
