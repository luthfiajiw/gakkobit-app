import { jsonRequest, v4Request } from '$lib/api/v4-request';
import type { LeagueBoard, LeagueResult } from '../../domain/entities/league.entity';
import type { LeagueRepository } from '../../domain/repositories/league.repository';

export class LeagueRepositoryImpl implements LeagueRepository {
	constructor(private readonly fetcher: typeof fetch) {}

	current(): Promise<LeagueBoard> {
		return v4Request<LeagueBoard>('/leagues/current', undefined, this.fetcher);
	}

	tiers(): Promise<string[]> {
		return v4Request<string[]>('/leagues/tiers', undefined, this.fetcher);
	}

	history(): Promise<LeagueResult[]> {
		return v4Request<LeagueResult[]>('/leagues/history', undefined, this.fetcher);
	}

	participate(enabled: boolean): Promise<LeagueBoard> {
		return v4Request<LeagueBoard>(
			'/leagues/participation',
			jsonRequest('PUT', { enabled }),
			this.fetcher
		);
	}
}
