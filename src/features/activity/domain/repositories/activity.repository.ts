import type { ActivityHistoryPage } from '../entities/activity-history.entity';
import type {
	ActivityHeatmap,
	ActivityTodaySummary,
	ActivityXpSummary,
	LearningProgress,
	PracticeCompletePayload,
	PracticeCompleteResult
} from '../entities/activity.entity';

export interface ActivityRepository {
	getHistory(query: URLSearchParams, detail?: boolean): Promise<ActivityHistoryPage>;
	getToday(): Promise<ActivityTodaySummary>;
	getHeatmap(days?: number): Promise<ActivityHeatmap>;
	completePractice(payload: PracticeCompletePayload): Promise<PracticeCompleteResult>;
	getLearningProgress(): Promise<LearningProgress>;
	getXpSummary(): Promise<ActivityXpSummary>;
}
