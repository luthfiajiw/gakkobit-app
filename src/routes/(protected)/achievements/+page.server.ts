import type { PageServerLoad } from './$types';
import { achievementRepository } from '$features/achievement/data/repositories/achievement.repository.impl';

export const load: PageServerLoad = async () => ({
	items: await achievementRepository.list().catch(() => null)
});
