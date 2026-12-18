import { socialRepository } from '$features/user/data/repositories/user-social.repository.impl';
import type { PageServerLoad } from './$types';

export const load: PageServerLoad = async () => ({
	settings: await socialRepository.settings().catch(() => null)
});
