import type { ActivityHistoryPage } from '../entities/activity-history.entity';
import type {
	ActivityHeatmap,
	ActivityTodaySummary,
	ActivityXpSummary,
	LearningProgress,
	PracticeCompletePayload,
	PracticeCompleteResult
} from '../entities/activity.entity';
import type { ActivityRepository } from '../repositories/activity.repository';

export class GetActivityHistoryUseCase {
	constructor(private readonly repository: ActivityRepository) {}
	exec(query: URLSearchParams, detail?: boolean): Promise<ActivityHistoryPage> {
		return this.repository.getHistory(query, detail);
	}
}

export class GetActivityTodayUseCase {
	constructor(private readonly repository: ActivityRepository) {}
	exec(): Promise<ActivityTodaySummary> {
		return this.repository.getToday();
	}
}

export class GetActivityHeatmapUseCase {
	constructor(private readonly repository: ActivityRepository) {}
	exec(days?: number): Promise<ActivityHeatmap> {
		return this.repository.getHeatmap(days);
	}
}

export class CompletePracticeActivityUseCase {
	constructor(private readonly repository: ActivityRepository) {}
	exec(payload: PracticeCompletePayload): Promise<PracticeCompleteResult> {
		return this.repository.completePractice(payload);
	}
}

export class GetActivityLearningProgressUseCase {
	constructor(private readonly repository: ActivityRepository) {}
	exec(): Promise<LearningProgress> {
		return this.repository.getLearningProgress();
	}
}

export class GetActivityXpSummaryUseCase {
	constructor(private readonly repository: ActivityRepository) {}
	exec(): Promise<ActivityXpSummary> {
		return this.repository.getXpSummary();
	}
}
