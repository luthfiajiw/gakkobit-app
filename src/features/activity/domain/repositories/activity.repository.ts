import type {
	ActivityHeatmap,
	ActivityTodaySummary,
	LearningProgress,
	PracticeCompletePayload,
	PracticeCompleteResult
} from '../entities/activity.entity';

export interface ActivityRepository {
	getToday(): Promise<ActivityTodaySummary>;
	getHeatmap(days?: number): Promise<ActivityHeatmap>;
	completePractice(payload: PracticeCompletePayload): Promise<PracticeCompleteResult>;
	getLearningProgress(): Promise<LearningProgress>;
}
