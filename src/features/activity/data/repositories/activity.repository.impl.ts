import type {
	ActivityHeatmap,
	ActivityTodaySummary,
	LearningProgress,
	PracticeCompletePayload,
	PracticeCompleteResult
} from '../../domain/entities/activity.entity';
import type { ActivityRepository } from '../../domain/repositories/activity.repository';
import { ActivitySource } from '../sources/activity.source';

export class ActivityRepositoryImpl implements ActivityRepository {
	constructor(private readonly source: ActivitySource) {}

	getHistory(query: URLSearchParams, detail = false) {
		return this.source.getHistory(query, detail);
	}

	getToday(): Promise<ActivityTodaySummary> {
		return this.source.getToday();
	}

	getHeatmap(days?: number): Promise<ActivityHeatmap> {
		return this.source.getHeatmap(days);
	}

	completePractice(payload: PracticeCompletePayload): Promise<PracticeCompleteResult> {
		return this.source.completePractice(payload);
	}

	getLearningProgress(): Promise<LearningProgress> {
		return this.source.getLearningProgress();
	}
}
