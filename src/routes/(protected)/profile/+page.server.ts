import type { Actions, PageServerLoad } from './$types';
import { jlptRepository } from '$dependencies/jlpt.dependency';
import { activityRepository } from '$dependencies/activity.dependency';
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
	const historyQuery = new URLSearchParams();
	const historyActive = event.url.searchParams.get('tab') === 'history';
	if (historyActive) {
		for (const key of ['search', 'kind', 'date_from', 'date_to']) {
			const value = event.url.searchParams.get(key);
			if (value) historyQuery.set(key, value);
		}
		event.setHeaders({ 'cache-control': 'private, no-store' });
	}
	const [profileData, placementStatus, history] = await Promise.all([
		loadUserProfile(event),
		jlptRepository.getPlacementStatus().catch(() => null),
		historyActive ? activityRepository.getHistory(historyQuery).catch(() => null) : null
	]);
	return {
		...profileData,
		placementStatus,
		history,
		historyQuery: historyQuery.toString()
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
