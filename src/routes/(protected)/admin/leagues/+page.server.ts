import { getLeagueAdminMembersUseCase } from '$dependencies/league.dependency';
import { parsePaginationParams } from '$lib/models/pagination.model';
import type { PageServerLoad } from './$types';

export const load: PageServerLoad = async ({ url, parent }) => {
	await parent();
	const options = parsePaginationParams(url);
	const params = new URLSearchParams({
		page: String(options.page),
		limit: String(options.limit),
		search: options.search
	});
	const flagged = url.searchParams.get('flagged') === '1';
	return {
		flagged,
		members: await getLeagueAdminMembersUseCase.exec(params, flagged).catch(() => null)
	};
};
