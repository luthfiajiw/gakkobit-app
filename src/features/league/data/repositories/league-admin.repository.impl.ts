import type { PaginatedResult } from '$lib/models/pagination.model';
import { jsonRequest, v4Request } from '$lib/api/v4-request';
import type { LeagueAdminMember } from '../../domain/entities/league-admin.entity';

export const leagueAdminRepository = {
	list: (params: URLSearchParams, flagged: boolean) =>
		v4Request<PaginatedResult<LeagueAdminMember>>('/admin/leagues/' + (flagged ? 'flags' : 'memberships') + '?' + params),
	moderate: (user: string, reason: string, xp: number | null) =>
		v4Request<null>(`/admin/leagues/memberships/${encodeURIComponent(user)}/moderate`,
			jsonRequest('POST', { reason, disqualify: xp === null, xp_delta: xp }))
};
