import { getUserSocialSettingsUseCase } from '$dependencies/user.dependency';
import type { PageServerLoad } from './$types';

export const load: PageServerLoad = async () => ({
	settings: await getUserSocialSettingsUseCase.exec().catch(() => null)
});
