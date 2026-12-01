import type { ActivityHeatmap, ActivityTodaySummary } from '../entities/activity.entity';

export interface ActivityRepository {
	getToday(): Promise<ActivityTodaySummary>;
	getHeatmap(days?: number): Promise<ActivityHeatmap>;
}
