import { jsonRequest, v4Request } from '$lib/api/v4-request';
import type { LeagueBoard, LeagueResult } from '../../domain/entities/league.entity';

export const leagueRepository = {
	current: () => v4Request<LeagueBoard>('/leagues/current'),
	tiers: () => v4Request<string[]>('/leagues/tiers'),
	history: () => v4Request<LeagueResult[]>('/leagues/history'),
	participate: (enabled: boolean) =>
		v4Request<LeagueBoard>('/leagues/participation', jsonRequest('PUT', { enabled }))
};
