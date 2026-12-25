import type { Actions, PageServerLoad } from './$types';
import { v4Request } from '$lib/api/v4-request';
import type { ActivityXpSummary } from '$features/activity/domain/entities/activity.entity';
import {
	getJlptPlacementStatusUseCase
} from '$dependencies/jlpt.dependency';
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
	const [xp, profileData, placementStatus, history] = await Promise.all([
		v4Request<ActivityXpSummary>('/activity/xp-summary').catch(() => null),
		loadUserProfile(event),
		getJlptPlacementStatusUseCase.exec().catch(() => null),
		historyActive ? activityRepository.getHistory(historyQuery).catch(() => null) : null
	]);
	return {
		...profileData,
		accountLevel: xp?.account_level,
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
