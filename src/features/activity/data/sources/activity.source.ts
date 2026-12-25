import { requestJson } from '$lib/http/request-json';
import type { ActivityHistoryPage } from '../../domain/entities/activity-history.entity';
import type {
	ActivityHeatmap,
	ActivityTodaySummary,
	ActivityXpSummary,
	LearningProgress,
	PracticeCompletePayload,
	PracticeCompleteResult
} from '../../domain/entities/activity.entity';

type ApiPayload<T> = { success?: boolean; data: T; error?: string; message?: string };

export class ActivitySource {
	constructor(private readonly fetcher: typeof fetch) {}

	async getHistory(query: URLSearchParams, detail = false): Promise<ActivityHistoryPage> {
		const path = detail ? '/api/v1/activity/history/srs' : '/api/v1/activity/history';
		return (await requestJson<ApiPayload<ActivityHistoryPage>>(this.fetcher, `${path}?${query}`))
			.data;
	}

	async getToday(): Promise<ActivityTodaySummary> {
		return (
			await requestJson<ApiPayload<ActivityTodaySummary>>(this.fetcher, '/api/v1/activity/today')
		).data;
	}

	async getHeatmap(days = 365): Promise<ActivityHeatmap> {
		const clampedDays = Math.min(365, Math.max(1, Math.trunc(days)));
		return (
			await requestJson<ApiPayload<ActivityHeatmap>>(
				this.fetcher,
				`/api/v1/activity/heatmap?days=${clampedDays}`
			)
		).data;
	}

	async completePractice(payload: PracticeCompletePayload): Promise<PracticeCompleteResult> {
		return (
			await requestJson<ApiPayload<PracticeCompleteResult>>(
				this.fetcher,
				'/api/v1/practice/complete',
				{
					method: 'POST',
					body: JSON.stringify(payload)
				}
			)
		).data;
	}

	async getLearningProgress(): Promise<LearningProgress> {
		return (
			await requestJson<ApiPayload<LearningProgress>>(
				this.fetcher,
				'/api/v1/activity/learning-progress'
			)
		).data;
	}

	async getXpSummary(): Promise<ActivityXpSummary> {
		return (
			await requestJson<ApiPayload<ActivityXpSummary>>(
				this.fetcher,
				'/api/v1/activity/xp-summary'
			)
		).data;
	}
}
