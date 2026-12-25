import type { PaginatedResult } from '$lib/models/pagination.model';
import { jsonRequest, v4Request } from '$lib/api/v4-request';
import type { LeagueAdminMember } from '../../domain/entities/league-admin.entity';
import type { LeagueAdminRepository } from '../../domain/repositories/league.repository';

export class LeagueAdminRepositoryImpl implements LeagueAdminRepository {
	constructor(private readonly fetcher: typeof fetch) {}

	list(params: URLSearchParams, flagged: boolean): Promise<PaginatedResult<LeagueAdminMember>> {
		return v4Request<PaginatedResult<LeagueAdminMember>>(
			`/admin/leagues/${flagged ? 'flags' : 'memberships'}?${params}`,
			undefined,
			this.fetcher
		);
	}

	moderate(userId: string, reason: string, xpDelta: number | null): Promise<null> {
		return v4Request<null>(
			`/admin/leagues/memberships/${encodeURIComponent(userId)}/moderate`,
			jsonRequest('POST', { reason, disqualify: xpDelta === null, xp_delta: xpDelta }),
			this.fetcher
		);
	}
}
