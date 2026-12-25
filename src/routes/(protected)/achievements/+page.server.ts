import { getAchievementsUseCase } from '$dependencies/achievement.dependency';
import type { PageServerLoad } from './$types';

export const load: PageServerLoad = async () => ({
	items: await getAchievementsUseCase.exec().catch(() => null)
});
