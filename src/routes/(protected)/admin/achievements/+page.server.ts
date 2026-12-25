import { getAchievementAdminListUseCase } from '$dependencies/achievement.dependency';
import type { PageServerLoad } from './$types';

export const load: PageServerLoad = async ({ parent }) => {
	await parent();
	return { items: await getAchievementAdminListUseCase.exec().catch(() => null) };
};
