import { requestJson } from '$lib/http/request-json';
import type { ActivityHeatmap, ActivityTodaySummary } from '../../domain/entities/activity.entity';

type ApiPayload<T> = { success?: boolean; data: T; error?: string; message?: string };

export class ActivitySource {
	constructor(private readonly fetcher: typeof fetch) {}

	async getToday(): Promise<ActivityTodaySummary> {
		return (await requestJson<ApiPayload<ActivityTodaySummary>>(this.fetcher, '/api/v1/activity/today'))
			.data;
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
}
