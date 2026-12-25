import type { PaginatedResult } from '$lib/models/pagination.model';
import type { LeagueAdminMember } from '../entities/league-admin.entity';
import type { LeagueBoard, LeagueResult } from '../entities/league.entity';

export interface LeagueRepository {
	current(): Promise<LeagueBoard>;
	tiers(): Promise<string[]>;
	history(): Promise<LeagueResult[]>;
	participate(enabled: boolean): Promise<LeagueBoard>;
}

export interface LeagueAdminRepository {
	list(params: URLSearchParams, flagged: boolean): Promise<PaginatedResult<LeagueAdminMember>>;
	moderate(userId: string, reason: string, xpDelta: number | null): Promise<null>;
}
