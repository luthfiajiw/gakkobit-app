import { activityRepository } from '$dependencies/activity.dependency';
import { srsRepository } from '$dependencies/srs.dependency';
import type {
	ActivityHeatmap,
	ActivityTodaySummary,
	LearningProgress
} from '$features/activity/domain/entities/activity.entity';
import type { SrsStats, SrsSummary } from '$features/srs/domain/entities/srs.entity';
import type { PageServerLoad } from './$types';

export const load: PageServerLoad = async () => {
	let srsSummary: SrsSummary | null = null;
	let activityToday: ActivityTodaySummary | null = null;
	let srsStats: SrsStats | null = null;
	let activityHeatmap: ActivityHeatmap | null = null;
	let learningProgress: LearningProgress | null = null;
	let errorMessage: string | null = null;

	const [srsResult, activityResult, statsResult, heatmapResult, progressResult] =
		await Promise.allSettled([
			srsRepository.getSummary(),
			activityRepository.getToday(),
			srsRepository.getStats(),
			activityRepository.getHeatmap(365),
			activityRepository.getLearningProgress()
		]);

	if (srsResult.status === 'fulfilled') {
		srsSummary = srsResult.value;
	} else {
		errorMessage = 'Sebagian data ringkasan belajar belum dapat dimuat.';
	}

	if (activityResult.status === 'fulfilled') {
		activityToday = activityResult.value;
	} else {
		errorMessage = 'Sebagian data ringkasan belajar belum dapat dimuat.';
	}

	if (statsResult.status === 'fulfilled') {
		srsStats = statsResult.value;
	} else {
		errorMessage = 'Sebagian data ringkasan belajar belum dapat dimuat.';
	}

	if (heatmapResult.status === 'fulfilled') {
		activityHeatmap = heatmapResult.value;
	} else {
		errorMessage = 'Sebagian data ringkasan belajar belum dapat dimuat.';
	}

	if (progressResult.status === 'fulfilled') {
		learningProgress = progressResult.value;
	} else {
		errorMessage = 'Sebagian data ringkasan belajar belum dapat dimuat.';
	}

	return {
		srsSummary,
		activityToday,
		srsStats,
		activityHeatmap,
		learningProgress,
		errorMessage
	};
};
