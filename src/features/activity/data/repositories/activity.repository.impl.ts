import type { ActivityHeatmap, ActivityTodaySummary } from '../../domain/entities/activity.entity';
import type { ActivityRepository } from '../../domain/repositories/activity.repository';
import { ActivitySource } from '../sources/activity.source';

export class ActivityRepositoryImpl implements ActivityRepository {
	constructor(private readonly source: ActivitySource) {}

	getToday(): Promise<ActivityTodaySummary> {
		return this.source.getToday();
	}

	getHeatmap(days?: number): Promise<ActivityHeatmap> {
		return this.source.getHeatmap(days);
	}
}
