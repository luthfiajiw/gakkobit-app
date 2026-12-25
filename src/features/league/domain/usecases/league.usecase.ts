import type { PaginatedResult } from '$lib/models/pagination.model';
import type { LeagueAdminMember } from '../entities/league-admin.entity';
import type { LeagueBoard, LeagueResult } from '../entities/league.entity';
import type { LeagueAdminRepository, LeagueRepository } from '../repositories/league.repository';

export class GetCurrentLeagueBoardUseCase {
	constructor(private readonly repository: LeagueRepository) {}
	exec(): Promise<LeagueBoard> {
		return this.repository.current();
	}
}

export class GetLeagueTiersUseCase {
	constructor(private readonly repository: LeagueRepository) {}
	exec(): Promise<string[]> {
		return this.repository.tiers();
	}
}

export class GetLeagueHistoryUseCase {
	constructor(private readonly repository: LeagueRepository) {}
	exec(): Promise<LeagueResult[]> {
		return this.repository.history();
	}
}

export class SetLeagueParticipationUseCase {
	constructor(private readonly repository: LeagueRepository) {}
	exec(enabled: boolean): Promise<LeagueBoard> {
		return this.repository.participate(enabled);
	}
}

export class GetLeagueAdminMembersUseCase {
	constructor(private readonly repository: LeagueAdminRepository) {}
	exec(params: URLSearchParams, flagged: boolean): Promise<PaginatedResult<LeagueAdminMember>> {
		return this.repository.list(params, flagged);
	}
}

export class ModerateLeagueMemberUseCase {
	constructor(private readonly repository: LeagueAdminRepository) {}
	exec(userId: string, reason: string, xpDelta: number | null): Promise<null> {
		return this.repository.moderate(userId, reason, xpDelta);
	}
}
