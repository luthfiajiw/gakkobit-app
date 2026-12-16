import type { Actions, PageServerLoad } from './$types';
import { jlptRepository } from '$dependencies/jlpt.dependency';
import { loadUserProfile } from '$features/user/presentation/server/user-profile-loaders';
import {
	updateProfile,
	updatePreferences,
	changePassword,
	revokeSessions,
	requestLinkGoogleCode,
	verifyLinkGoogleCode,
	linkGoogle,
	unlinkGoogle
} from '$features/user/presentation/server/user-profile-actions';

export const load: PageServerLoad = async (event) => {
	const [profileData, placementStatus] = await Promise.all([
		loadUserProfile(event),
		jlptRepository.getPlacementStatus().catch(() => null)
	]);
	return {
		...profileData,
		placementStatus
	};
};

export const actions: Actions = {
	updateProfile,
	updatePreferences,
	changePassword,
	revokeSessions,
	requestLinkGoogleCode,
	verifyLinkGoogleCode,
	linkGoogle,
	unlinkGoogle
};
