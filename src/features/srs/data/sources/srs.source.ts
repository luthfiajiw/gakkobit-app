import { requestJson } from '$lib/http/request-json';
import type {
	SrsEnrollPayload,
	SrsEnrollmentStatus,
	SrsSession,
	SrsStats,
	SrsSummary,
	SrsTopicEnrollmentStatus,
	SubmitSrsReviewPayload,
	SubmitSrsReviewResult
} from '../../domain/entities/srs.entity';

type ApiPayload<T> = { success?: boolean; data: T; error?: string; message?: string };

export class SrsSource {
	constructor(private readonly fetcher: typeof fetch) {}

	private srsRequest<T>(path: string, options: RequestInit = {}): Promise<T> {
		return requestJson<T>(this.fetcher, `/api/v1/srs${path}`, options);
	}

	async getSummary(): Promise<SrsSummary> {
		return (await this.srsRequest<ApiPayload<SrsSummary>>('/summary')).data;
	}

	async getSession(): Promise<SrsSession> {
		return (await this.srsRequest<ApiPayload<SrsSession>>('/session')).data;
	}

	async getStats(): Promise<SrsStats> {
		return (await this.srsRequest<ApiPayload<SrsStats>>('/stats')).data;
	}

	async submitReview(payload: SubmitSrsReviewPayload): Promise<SubmitSrsReviewResult> {
		return (
			await this.srsRequest<ApiPayload<SubmitSrsReviewResult>>('/reviews', {
				method: 'POST',
				body: JSON.stringify(payload)
			})
		).data;
	}

	async getTopicStatus(topicId: string): Promise<SrsTopicEnrollmentStatus> {
		return (
			await this.srsRequest<ApiPayload<SrsTopicEnrollmentStatus>>(
				`/topics/${encodeURIComponent(topicId)}/status`
			)
		).data;
	}

	async enroll(payload: SrsEnrollPayload): Promise<SrsEnrollmentStatus> {
		return (
			await this.srsRequest<ApiPayload<SrsEnrollmentStatus>>('/enrollments', {
				method: 'POST',
				body: JSON.stringify(payload)
			})
		).data;
	}

	async enrollTopic(topicId: string): Promise<SrsTopicEnrollmentStatus> {
		return (
			await this.srsRequest<ApiPayload<SrsTopicEnrollmentStatus>>(
				`/topics/${encodeURIComponent(topicId)}/enroll`,
				{
					method: 'POST'
				}
			)
		).data;
	}

	async resetTopic(topicId: string): Promise<void> {
		await this.srsRequest(`/topics/${encodeURIComponent(topicId)}`, {
			method: 'DELETE'
		});
	}
}
