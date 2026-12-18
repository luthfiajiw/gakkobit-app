import { parsePaginationParams } from '$lib/models/pagination.model';
import { leagueAdminRepository } from '$features/league/data/repositories/league-admin.repository.impl';
import type { PageServerLoad } from './$types';

export const load: PageServerLoad = async ({ url, parent }) => {
	await parent();
	const options = parsePaginationParams(url);
	const params = new URLSearchParams({ page: String(options.page), limit: String(options.limit), search: options.search });
	const flagged = url.searchParams.get('flagged') === '1';
	return { flagged, members: await leagueAdminRepository.list(params, flagged).catch(() => null) };
};
