import {
	getCurrentLeagueBoardUseCase,
	getLeagueHistoryUseCase,
	getLeagueTiersUseCase
} from '$dependencies/league.dependency';
import type { PageServerLoad } from './$types';

export const load: PageServerLoad = async () => {
	const [board, tiers, history] = await Promise.all([
		getCurrentLeagueBoardUseCase.exec().catch(() => null),
		getLeagueTiersUseCase.exec().catch(() => []),
		getLeagueHistoryUseCase.exec().catch(() => [])
	]);
	return { board, tiers, history };
};
