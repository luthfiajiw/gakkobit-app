import type { PageServerLoad } from './$types';
import { leagueRepository } from '$features/league/data/repositories/league.repository.impl';

export const load: PageServerLoad = async () => {
	const [board, tiers, history] = await Promise.all([
		leagueRepository.current().catch(() => null),
		leagueRepository.tiers().catch(() => []),
		leagueRepository.history().catch(() => [])
	]);
	return { board, tiers, history };
};
