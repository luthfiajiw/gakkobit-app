import { requestFetch } from '#request-fetch';
import { ActivitySource } from '$features/activity/data/sources/activity.source';
import { ActivityRepositoryImpl } from '$features/activity/data/repositories/activity.repository.impl';
import {
	CompletePracticeActivityUseCase,
	GetActivityHeatmapUseCase,
	GetActivityHistoryUseCase,
	GetActivityLearningProgressUseCase,
	GetActivityTodayUseCase,
	GetActivityXpSummaryUseCase
} from '$features/activity/domain/usecases/activity.usecase';

export const activityRepository = new ActivityRepositoryImpl(new ActivitySource(requestFetch));

export const getActivityHistoryUseCase = new GetActivityHistoryUseCase(activityRepository);
export const getActivityTodayUseCase = new GetActivityTodayUseCase(activityRepository);
export const getActivityHeatmapUseCase = new GetActivityHeatmapUseCase(activityRepository);
export const completePracticeActivityUseCase = new CompletePracticeActivityUseCase(
	activityRepository
);
export const getActivityLearningProgressUseCase = new GetActivityLearningProgressUseCase(
	activityRepository
);
export const getActivityXpSummaryUseCase = new GetActivityXpSummaryUseCase(activityRepository);
