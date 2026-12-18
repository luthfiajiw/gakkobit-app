import type { PageServerLoad } from './$types';
import { achievementAdminRepository } from '$features/achievement/data/repositories/achievement-admin.repository.impl';

export const load: PageServerLoad = async ({ parent }) => {
	await parent();
	return { items: await achievementAdminRepository.list().catch(() => null) };
};
