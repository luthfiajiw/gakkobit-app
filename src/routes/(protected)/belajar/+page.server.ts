import { env } from '$env/dynamic/private';
import { learningPathRepository } from '$dependencies/belajar.dependency';
import { activityRepository } from '$dependencies/activity.dependency';
import { v4Request, V4RequestError } from '$lib/api/v4-request';
import type { ActivityXpSummary } from '$features/activity/domain/entities/activity.entity';
import type { PracticeLibrary } from '$features/belajar/domain/entities/belajar-path.entity';
import type { PageServerLoad } from './$types';

export const load: PageServerLoad = async ({ url, setHeaders }) => {
	setHeaders({ 'cache-control': 'private, no-store' });
	const course = url.searchParams.get('course') || undefined;
	const practice = url.searchParams.get('latihan');
	const library = url.searchParams.get('tab') === 'latihan';
	const focus = url.searchParams.get('aktivitas');
	if (env.LEARNING_PATH_ENABLED === 'false') return { disabled: true };
	try {
		const [path, xp, today, detail, catalog] = await Promise.all([
			learningPathRepository.path(course),
			v4Request<ActivityXpSummary>('/activity/xp-summary').catch(() => null),
			activityRepository.getToday().catch(() => null),
			practice ? learningPathRepository.detail(practice) : null,
			library
				? v4Request<{ counts: PracticeLibrary; enforced: boolean }>('/learning-path/library').catch(
						() => null
					)
				: null
		]);
		return {
			path,
			xp,
			today,
			detail,
			library,
			counts: catalog?.counts ?? null,
			focus,
			enforced: catalog?.enforced ?? false,
			celebrate: env.LEARNING_PATH_CELEBRATIONS_ENABLED !== 'false'
		};
	} catch (e) {
		if (!course && !practice && e instanceof V4RequestError && e.status === 404)
			return { disabled: true };
		return {
			error: practice
				? 'Latihan belum terbuka atau tidak tersedia.'
				: 'Jalur belajar belum dapat dimuat.'
		};
	}
};
