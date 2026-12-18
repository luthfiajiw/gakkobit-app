import {
	defaultPaginationMeta,
	type PaginatedResult,
	type PaginationMeta
} from '$lib/models/pagination.model';
import {
	JlptApiError,
	type JlptActiveSessionData,
	type JlptAdminCreatePackagePayload,
	type JlptAdminPackageDetail,
	type JlptAdminPackageListQuery,
	type JlptAdminPackageSummary,
	type JlptAdminQuestionDetail,
	type JlptAdminQuestionListQuery,
	type JlptAdminQuestionPayload,
	type JlptAdminQuestionSummary,
	type JlptAdminStimulusGroup,
	type JlptAdminStimulusGroupPayload,
	type JlptAdminStimulusListQuery,
	type JlptAdminUpdatePackagePayload,
	type JlptAnswerInput,
	type JlptAttemptDetailData,
	type JlptAttemptState,
	type JlptLevelBlueprint,
	type JlptMedia,
	type JlptRenderAudioResult,
	type JlptSaveAnswersResult,
	type JlptSessionSubmitResult,
	type JlptStudentPackageDetail,
	type JlptStudentPackageListQuery,
	type JlptStudentPackageSummary,
	type JlptVoiceInfo
} from '../../domain/entities/jlpt.entity';
import type {
	GrammarStarCheckResponse,
	MistakeCounts,
	MistakeListItem,
	MistakeListQuery,
	MistakeListResult,
	MistakeReviewAnswerPayload,
	MistakeReviewQuery,
	MistakeReviewSession,
	MistakeReviewSubmitResult,
	ReadingCheckAnswerInput,
	ReadingCheckResponse,
	WeaknessAnalysisData
} from '../../domain/entities/jlpt-mistake.entity';
import type {
	PlacementAbandonResult,
	PlacementAttemptDetail,
	PlacementDismissResult,
	PlacementStageAnswerInput,
	PlacementStageCode,
	PlacementStageSubmitResult,
	PlacementStatusData
} from '../../domain/entities/jlpt-placement.entity';

interface ApiPayload<T> {
	success?: boolean;
	data: T;
	meta?: PaginationMeta;
	error?: string;
	message?: string;
	code?: string;
	field_errors?: Record<string, string>;
}

function inferMediaMime(file: File, kind?: 'image' | 'audio'): string {
	if (kind === 'audio' || file.type === 'audio/mpeg' || /\.mp3$/i.test(file.name)) {
		return 'audio/mpeg';
	}
	if (file.type === 'image/png' || /\.png$/i.test(file.name)) return 'image/png';
	if (file.type === 'image/webp' || /\.webp$/i.test(file.name)) return 'image/webp';
	return file.type || 'image/jpeg';
}

export class JlptSource {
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
			if (response.status === 204) {
				return { success: true, data: undefined as T };
			}
			const payload = (await response.json().catch(() => ({}))) as ApiPayload<T>;
			if (!response.ok) {
				throw new JlptApiError(
					response.status,
					payload?.error || payload?.message || 'Operasi JLPT gagal. Silakan coba lagi.',
					payload?.code ?? '',
					payload?.field_errors ?? {}
				);
			}
			return payload;
		} catch (cause) {
			if (cause instanceof JlptApiError) throw cause;
			throw new JlptApiError(502, 'Gagal terhubung ke server.');
		}
	}

	// --- Student ---

	async listBlueprints(): Promise<JlptLevelBlueprint[]> {
		const payload = await this.request<
			JlptLevelBlueprint[] | { levels?: JlptLevelBlueprint[]; blueprints?: JlptLevelBlueprint[] }
		>('/api/v1/jlpt/blueprints');
		if (Array.isArray(payload.data)) return payload.data;
		if (payload.data && Array.isArray(payload.data.levels)) return payload.data.levels;
		if (payload.data && Array.isArray(payload.data.blueprints)) return payload.data.blueprints;
		return [];
	}

	async listMockPackages(
		query: JlptStudentPackageListQuery = {}
	): Promise<PaginatedResult<JlptStudentPackageSummary>> {
		const params = new URLSearchParams();
		if (query.level) params.set('level', query.level);
		if (query.search) params.set('search', query.search);
		if (query.page) params.set('page', String(query.page));
		if (query.limit) params.set('limit', String(query.limit));
		const qs = params.toString();
		const payload = await this.request<JlptStudentPackageSummary[]>(
			`/api/v1/jlpt/mock/packages${qs ? `?${qs}` : ''}`
		);
		const items = payload.data ?? [];
		return {
			items,
			meta: payload.meta ?? defaultPaginationMeta(items.length, query.limit ?? 12, query.page ?? 1)
		};
	}

	async getMockPackage(id: string): Promise<JlptStudentPackageDetail> {
		return (
			await this.request<JlptStudentPackageDetail>(
				`/api/v1/jlpt/mock/packages/${encodeURIComponent(id)}`
			)
		).data;
	}

	async startOrResumeAttempt(packageId: string): Promise<JlptAttemptState> {
		return (
			await this.request<JlptAttemptState>(
				`/api/v1/jlpt/mock/packages/${encodeURIComponent(packageId)}/attempts`,
				{
					method: 'POST'
				}
			)
		).data;
	}

	async getAttemptDetail(attemptId: string): Promise<JlptAttemptDetailData> {
		return (
			await this.request<JlptAttemptDetailData>(
				`/api/v1/jlpt/mock/attempts/${encodeURIComponent(attemptId)}`
			)
		).data;
	}

	async startSession(attemptId: string, sessionAttemptId: string): Promise<JlptActiveSessionData> {
		return (
			await this.request<JlptActiveSessionData>(
				`/api/v1/jlpt/mock/attempts/${encodeURIComponent(attemptId)}/sessions/${encodeURIComponent(sessionAttemptId)}/start`,
				{
					method: 'POST'
				}
			)
		).data;
	}

	async saveSessionAnswers(
		attemptId: string,
		sessionAttemptId: string,
		answers: JlptAnswerInput[]
	): Promise<JlptSaveAnswersResult> {
		return (
			await this.request<JlptSaveAnswersResult>(
				`/api/v1/jlpt/mock/attempts/${encodeURIComponent(attemptId)}/sessions/${encodeURIComponent(sessionAttemptId)}/answers`,
				{
					method: 'PUT',
					body: JSON.stringify({ answers })
				}
			)
		).data;
	}

	async submitSession(
		attemptId: string,
		sessionAttemptId: string,
		answers?: JlptAnswerInput[]
	): Promise<JlptSessionSubmitResult> {
		const body = answers ? JSON.stringify({ answers }) : JSON.stringify({});
		return (
			await this.request<JlptSessionSubmitResult>(
				`/api/v1/jlpt/mock/attempts/${encodeURIComponent(attemptId)}/sessions/${encodeURIComponent(sessionAttemptId)}/submit`,
				{
					method: 'POST',
					body
				}
			)
		).data;
	}

	// --- Fase B: Server-Verified Capture (Dokkai & Bunpou ★) ---

	async checkReadingAnswers(
		readingId: string,
		answers: ReadingCheckAnswerInput[],
		completionId?: string
	): Promise<ReadingCheckResponse> {
		return (
			await this.request<ReadingCheckResponse>(
				`/api/v1/readings/${encodeURIComponent(readingId)}/check`,
				{
					method: 'POST',
					body: JSON.stringify({ answers, completion_id: completionId })
				}
			)
		).data;
	}

	async checkGrammarStar(
		grammarPointId: string,
		exampleId: string,
		placedTokens: string[]
	): Promise<GrammarStarCheckResponse> {
		return (
			await this.request<GrammarStarCheckResponse>(
				`/api/v1/grammar/points/${encodeURIComponent(grammarPointId)}/star-check`,
				{
					method: 'POST',
					body: JSON.stringify({
						example_id: exampleId,
						placed_tokens: placedTokens
					})
				}
			)
		).data;
	}

	// --- Fase B: Mistake Bank & Review Quiz ---

	async listMistakes(query: MistakeListQuery = {}): Promise<MistakeListResult> {
		const params = new URLSearchParams();
		if (query.status) params.set('status', query.status);
		if (query.source_type) params.set('source_type', query.source_type);
		if (query.level) params.set('level', query.level);
		if (query.section) params.set('section', query.section);
		if (query.mondai_type) params.set('mondai_type', query.mondai_type);
		if (query.page) params.set('page', String(query.page));
		if (query.limit) params.set('limit', String(query.limit));
		const qs = params.toString();
		const payload = await this.request<{ counts: MistakeCounts; items: MistakeListItem[] }>(
			`/api/v1/jlpt/mistakes${qs ? `?${qs}` : ''}`
		);
		const items = payload.data?.items ?? [];
		const counts = payload.data?.counts ?? { active: 0, mastered: 0, archived: 0 };
		return {
			counts,
			items,
			meta: payload.meta ?? defaultPaginationMeta(items.length, query.limit ?? 20, query.page ?? 1)
		};
	}

	async archiveMistake(id: string): Promise<MistakeListItem> {
		return (
			await this.request<MistakeListItem>(
				`/api/v1/jlpt/mistakes/${encodeURIComponent(id)}/archive`,
				{ method: 'POST' }
			)
		).data;
	}

	async unarchiveMistake(id: string): Promise<MistakeListItem> {
		return (
			await this.request<MistakeListItem>(
				`/api/v1/jlpt/mistakes/${encodeURIComponent(id)}/unarchive`,
				{ method: 'POST' }
			)
		).data;
	}

	async getMistakeReviewSession(query: MistakeReviewQuery = {}): Promise<MistakeReviewSession> {
		const params = new URLSearchParams();
		if (query.source_type) params.set('source_type', query.source_type);
		if (query.level) params.set('level', query.level);
		if (query.section) params.set('section', query.section);
		if (query.mondai_type) params.set('mondai_type', query.mondai_type);
		if (query.limit) params.set('limit', String(query.limit));
		const qs = params.toString();
		return (
			await this.request<MistakeReviewSession>(`/api/v1/jlpt/mistakes/review${qs ? `?${qs}` : ''}`)
		).data;
	}

	async submitMistakeReviewAnswer(
		mistakeId: string,
		payload: MistakeReviewAnswerPayload
	): Promise<MistakeReviewSubmitResult> {
		return (
			await this.request<MistakeReviewSubmitResult>(
				`/api/v1/jlpt/mistakes/${encodeURIComponent(mistakeId)}/review`,
				{
					method: 'POST',
					body: JSON.stringify(payload)
				}
			)
		).data;
	}

	// --- Fase B: Weakness Analysis ---

	async getWeaknessAnalysis(level?: string): Promise<WeaknessAnalysisData> {
		const params = new URLSearchParams();
		if (level) params.set('level', level);
		const qs = params.toString();
		return (await this.request<WeaknessAnalysisData>(`/api/v1/jlpt/analysis${qs ? `?${qs}` : ''}`))
			.data;
	}

	// --- Fase C: Placement Test ---

	async getPlacementStatus(): Promise<PlacementStatusData> {
		return (await this.request<PlacementStatusData>('/api/v1/jlpt/placement/status')).data;
	}

	async dismissPlacementOnboarding(): Promise<PlacementDismissResult> {
		return (
			await this.request<PlacementDismissResult>('/api/v1/jlpt/placement/dismiss-onboarding', {
				method: 'POST'
			})
		).data;
	}

	async startOrResumePlacementAttempt(): Promise<PlacementAttemptDetail> {
		return (
			await this.request<PlacementAttemptDetail>('/api/v1/jlpt/placement/attempts', {
				method: 'POST'
			})
		).data;
	}

	async getPlacementAttemptDetail(attemptId: string): Promise<PlacementAttemptDetail> {
		return (
			await this.request<PlacementAttemptDetail>(
				`/api/v1/jlpt/placement/attempts/${encodeURIComponent(attemptId)}`
			)
		).data;
	}

	async submitPlacementStage(
		attemptId: string,
		stageCode: PlacementStageCode,
		answers: PlacementStageAnswerInput[]
	): Promise<PlacementStageSubmitResult> {
		return (
			await this.request<PlacementStageSubmitResult>(
				`/api/v1/jlpt/placement/attempts/${encodeURIComponent(attemptId)}/stages/${encodeURIComponent(stageCode)}/submit`,
				{
					method: 'POST',
					body: JSON.stringify({ answers })
				}
			)
		).data;
	}

	async abandonPlacementAttempt(attemptId: string): Promise<PlacementAbandonResult> {
		return (
			await this.request<PlacementAbandonResult>(
				`/api/v1/jlpt/placement/attempts/${encodeURIComponent(attemptId)}/abandon`,
				{
					method: 'POST'
				}
			)
		).data;
	}

	// --- Admin Reference & Media ---

	async listAdminBlueprints(): Promise<JlptLevelBlueprint[]> {
		const payload = await this.request<
			JlptLevelBlueprint[] | { levels?: JlptLevelBlueprint[]; blueprints?: JlptLevelBlueprint[] }
		>('/api/v1/admin/jlpt/blueprints');
		if (Array.isArray(payload.data)) return payload.data;
		if (payload.data && Array.isArray(payload.data.levels)) return payload.data.levels;
		if (payload.data && Array.isArray(payload.data.blueprints)) return payload.data.blueprints;
		return [];
	}

	async listVoices(): Promise<JlptVoiceInfo[]> {
		return (await this.request<JlptVoiceInfo[]>('/api/v1/admin/jlpt/voices')).data ?? [];
	}

	async uploadMedia(file: File, kind?: 'image' | 'audio'): Promise<JlptMedia> {
		const form = new FormData();
		const mime = inferMediaMime(file, kind);
		form.set('file', new File([file], file.name, { type: mime }));
		if (kind) {
			form.set('kind', kind);
		}
		return (
			await this.request<JlptMedia>('/api/v1/admin/jlpt/media', {
				method: 'POST',
				body: form
			})
		).data;
	}

	// --- Admin Stimulus Groups ---

	async listStimulusGroups(
		query: JlptAdminStimulusListQuery = {}
	): Promise<PaginatedResult<JlptAdminStimulusGroup>> {
		const params = new URLSearchParams();
		if (query.level) params.set('level', query.level);
		if (query.section) params.set('section', query.section);
		if (query.search) params.set('search', query.search);
		if (query.page) params.set('page', String(query.page));
		if (query.limit) params.set('limit', String(query.limit));
		const qs = params.toString();
		const payload = await this.request<JlptAdminStimulusGroup[]>(
			`/api/v1/admin/jlpt/stimulus-groups${qs ? `?${qs}` : ''}`
		);
		const items = payload.data ?? [];
		return {
			items,
			meta: payload.meta ?? defaultPaginationMeta(items.length, query.limit ?? 20, query.page ?? 1)
		};
	}

	async getStimulusGroup(id: string): Promise<JlptAdminStimulusGroup> {
		return (
			await this.request<JlptAdminStimulusGroup>(
				`/api/v1/admin/jlpt/stimulus-groups/${encodeURIComponent(id)}`
			)
		).data;
	}

	async createStimulusGroup(
		payload: JlptAdminStimulusGroupPayload
	): Promise<JlptAdminStimulusGroup> {
		return (
			await this.request<JlptAdminStimulusGroup>('/api/v1/admin/jlpt/stimulus-groups', {
				method: 'POST',
				body: JSON.stringify(payload)
			})
		).data;
	}

	async updateStimulusGroup(
		id: string,
		payload: JlptAdminStimulusGroupPayload
	): Promise<JlptAdminStimulusGroup> {
		return (
			await this.request<JlptAdminStimulusGroup>(
				`/api/v1/admin/jlpt/stimulus-groups/${encodeURIComponent(id)}`,
				{
					method: 'PUT',
					body: JSON.stringify(payload)
				}
			)
		).data;
	}

	async deleteStimulusGroup(id: string): Promise<void> {
		await this.request(`/api/v1/admin/jlpt/stimulus-groups/${encodeURIComponent(id)}`, {
			method: 'DELETE'
		});
	}

	async renderStimulusGroupAudio(id: string): Promise<JlptRenderAudioResult> {
		return (
			await this.request<JlptRenderAudioResult>(
				`/api/v1/admin/jlpt/stimulus-groups/${encodeURIComponent(id)}/render-audio`,
				{ method: 'POST' }
			)
		).data;
	}

	// --- Admin Question Bank ---

	async listQuestions(
		query: JlptAdminQuestionListQuery = {}
	): Promise<PaginatedResult<JlptAdminQuestionSummary>> {
		const params = new URLSearchParams();
		if (query.level) params.set('level', query.level);
		if (query.section) params.set('section', query.section);
		if (query.mondai_type) params.set('mondai_type', query.mondai_type);
		if (query.usage) params.set('usage', query.usage);
		if (query.unassigned_mock) params.set('unassigned_mock', 'true');
		if (query.search) params.set('search', query.search);
		if (query.page) params.set('page', String(query.page));
		if (query.limit) params.set('limit', String(query.limit));
		const qs = params.toString();
		const payload = await this.request<JlptAdminQuestionSummary[]>(
			`/api/v1/admin/jlpt/questions${qs ? `?${qs}` : ''}`
		);
		const items = payload.data ?? [];
		return {
			items,
			meta: payload.meta ?? defaultPaginationMeta(items.length, query.limit ?? 20, query.page ?? 1)
		};
	}

	async getQuestion(id: string): Promise<JlptAdminQuestionDetail> {
		return (
			await this.request<JlptAdminQuestionDetail>(
				`/api/v1/admin/jlpt/questions/${encodeURIComponent(id)}`
			)
		).data;
	}

	async createQuestion(payload: JlptAdminQuestionPayload): Promise<JlptAdminQuestionDetail> {
		return (
			await this.request<JlptAdminQuestionDetail>('/api/v1/admin/jlpt/questions', {
				method: 'POST',
				body: JSON.stringify(payload)
			})
		).data;
	}

	async updateQuestion(
		id: string,
		payload: JlptAdminQuestionPayload
	): Promise<JlptAdminQuestionDetail> {
		return (
			await this.request<JlptAdminQuestionDetail>(
				`/api/v1/admin/jlpt/questions/${encodeURIComponent(id)}`,
				{
					method: 'PUT',
					body: JSON.stringify(payload)
				}
			)
		).data;
	}

	async deleteQuestion(id: string): Promise<void> {
		await this.request(`/api/v1/admin/jlpt/questions/${encodeURIComponent(id)}`, {
			method: 'DELETE'
		});
	}

	async renderQuestionAudio(id: string): Promise<JlptRenderAudioResult> {
		return (
			await this.request<JlptRenderAudioResult>(
				`/api/v1/admin/jlpt/questions/${encodeURIComponent(id)}/render-audio`,
				{ method: 'POST' }
			)
		).data;
	}

	// --- Admin Mock Packages ---

	async listPackages(
		query: JlptAdminPackageListQuery = {}
	): Promise<PaginatedResult<JlptAdminPackageSummary>> {
		const params = new URLSearchParams();
		if (query.level) params.set('level', query.level);
		if (query.search) params.set('search', query.search);
		if (query.page) params.set('page', String(query.page));
		if (query.limit) params.set('limit', String(query.limit));
		const qs = params.toString();
		const payload = await this.request<JlptAdminPackageSummary[]>(
			`/api/v1/admin/jlpt/packages${qs ? `?${qs}` : ''}`
		);
		const items = payload.data ?? [];
		return {
			items,
			meta: payload.meta ?? defaultPaginationMeta(items.length, query.limit ?? 20, query.page ?? 1)
		};
	}

	async getPackage(id: string): Promise<JlptAdminPackageDetail> {
		return (
			await this.request<JlptAdminPackageDetail>(
				`/api/v1/admin/jlpt/packages/${encodeURIComponent(id)}`
			)
		).data;
	}

	async createPackage(payload: JlptAdminCreatePackagePayload): Promise<JlptAdminPackageDetail> {
		return (
			await this.request<JlptAdminPackageDetail>('/api/v1/admin/jlpt/packages', {
				method: 'POST',
				body: JSON.stringify(payload)
			})
		).data;
	}

	async updatePackage(
		id: string,
		payload: JlptAdminUpdatePackagePayload
	): Promise<JlptAdminPackageDetail> {
		return (
			await this.request<JlptAdminPackageDetail>(
				`/api/v1/admin/jlpt/packages/${encodeURIComponent(id)}`,
				{
					method: 'PUT',
					body: JSON.stringify(payload)
				}
			)
		).data;
	}

	async publishPackage(id: string, isPublished: boolean): Promise<JlptAdminPackageDetail> {
		return (
			await this.request<JlptAdminPackageDetail>(
				`/api/v1/admin/jlpt/packages/${encodeURIComponent(id)}/publish`,
				{
					method: 'POST',
					body: JSON.stringify({ is_published: isPublished })
				}
			)
		).data;
	}

	async deletePackage(id: string): Promise<void> {
		await this.request(`/api/v1/admin/jlpt/packages/${encodeURIComponent(id)}`, {
			method: 'DELETE'
		});
	}
}
