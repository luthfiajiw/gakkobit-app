import {
	getActivityHeatmapUseCase,
	getActivityLearningProgressUseCase,
	getActivityTodayUseCase,
	getActivityXpSummaryUseCase
} from '$dependencies/activity.dependency';
import { getLearningPathUseCase } from '$dependencies/belajar.dependency';
import {
	getJlptPlacementStatusUseCase
} from '$dependencies/jlpt.dependency';
import {
	getSrsStatsUseCase
} from '$dependencies/srs.dependency';
import { env } from '$env/dynamic/private';
import type {
	ActivityHeatmap,
	ActivityTodaySummary,
	LearningProgress
} from '$features/activity/domain/entities/activity.entity';
import { pathActivities } from '$features/belajar/presentation/models/belajar-path.model';
import {
	courseResumeCookieName,
	readCourseResumeSelection
} from '$features/course/presentation/models/course-resume-selection';
import {
	loadDashboardCourseResume,
	type DashboardCourseResume
} from '$features/dashboard/presentation/server/dashboard-course-resume';
import type { PlacementStatusData } from '$features/jlpt/domain/entities/jlpt-placement.entity';
import type { SrsStats } from '$features/srs/domain/entities/srs.entity';
import type { PageServerLoad } from './$types';

export const load: PageServerLoad = async ({ cookies, locals, parent }) => {
	const { srsSummary } = await parent();
	let activityToday: ActivityTodaySummary | null = null;
	let srsStats: SrsStats | null = null;
	let activityHeatmap: ActivityHeatmap | null = null;
	let learningProgress: LearningProgress | null = null;
	let placementStatus: PlacementStatusData | null = null;
	let errorMessage: string | null = srsSummary
		? null
		: 'Sebagian data ringkasan belajar belum dapat dimuat.';

	const recentLesson = locals.user
		? readCourseResumeSelection(cookies.get(courseResumeCookieName), locals.user.id)
		: null;

	const [
		activityResult,
		statsResult,
		heatmapResult,
		progressResult,
		placementResult,
		xpResult,
		resumeResult,
		pathResult
	] = await Promise.allSettled([
		getActivityTodayUseCase.exec(),
		getSrsStatsUseCase.exec(),
		getActivityHeatmapUseCase.exec(365),
		getActivityLearningProgressUseCase.exec(),
		getJlptPlacementStatusUseCase.exec(),
		getActivityXpSummaryUseCase.exec(),
		loadDashboardCourseResume(recentLesson),
		env.LEARNING_PATH_ENABLED === 'false' ? null : getLearningPathUseCase.exec()
	]);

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
		pathHint:
			pathResult.status === 'fulfilled' && pathResult.value?.courses.length
				? {
						id: pathResult.value.course_id,
						title: pathResult.value.courses.find((c) => c.id === pathResult.value?.course_id)
							?.title,
						node: pathActivities(pathResult.value).find(
							(node) => node.id === pathResult.value?.recommended_activity_id
						)
					}
				: null,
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
