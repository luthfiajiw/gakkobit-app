import { activityRepository } from '$dependencies/activity.dependency';
import { jlptRepository } from '$dependencies/jlpt.dependency';
import { srsRepository } from '$dependencies/srs.dependency';
import type {
	ActivityHeatmap,
	ActivityTodaySummary,
	ActivityXpSummary,
	LearningProgress
} from '$features/activity/domain/entities/activity.entity';
import type { PlacementStatusData } from '$features/jlpt/domain/entities/jlpt-placement.entity';
import type { SrsStats, SrsSummary } from '$features/srs/domain/entities/srs.entity';
import {
	courseResumeCookieName,
	readCourseResumeSelection
} from '$features/course/presentation/models/course-resume-selection';
import {
	loadDashboardCourseResume,
	type DashboardCourseResume
} from '$features/dashboard/presentation/server/dashboard-course-resume';
import type { PageServerLoad } from './$types';
import { v4Request } from '$lib/api/v4-request';

export const load: PageServerLoad = async ({ cookies, locals }) => {
	let srsSummary: SrsSummary | null = null;
	let activityToday: ActivityTodaySummary | null = null;
	let srsStats: SrsStats | null = null;
	let activityHeatmap: ActivityHeatmap | null = null;
	let learningProgress: LearningProgress | null = null;
	let placementStatus: PlacementStatusData | null = null;
	let errorMessage: string | null = null;

	const recentLesson = locals.user
		? readCourseResumeSelection(cookies.get(courseResumeCookieName), locals.user.id)
		: null;

	const [
		srsResult,
		activityResult,
		statsResult,
		heatmapResult,
		progressResult,
		placementResult,
		xpResult,
		resumeResult
	] = await Promise.allSettled([
		srsRepository.getSummary(),
		activityRepository.getToday(),
		srsRepository.getStats(),
		activityRepository.getHeatmap(365),
		activityRepository.getLearningProgress(),
		jlptRepository.getPlacementStatus(),
		v4Request<ActivityXpSummary>('/activity/xp-summary'),
		loadDashboardCourseResume(recentLesson)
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

	if (placementResult.status === 'fulfilled') {
		placementStatus = placementResult.value;
	}

	return {
		srsSummary,
		activityToday,
		srsStats,
		activityHeatmap,
		learningProgress,
		placementStatus,
		xpSummary: xpResult.status === 'fulfilled' ? xpResult.value : null,
		courseResume:
			resumeResult.status === 'fulfilled'
				? resumeResult.value
				: ({ kind: 'error' } satisfies DashboardCourseResume),
		errorMessage
	};
};
