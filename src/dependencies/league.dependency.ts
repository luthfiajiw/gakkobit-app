import { requestFetch } from '#request-fetch';
import { LeagueAdminRepositoryImpl } from '$features/league/data/repositories/league-admin.repository.impl';
import { LeagueRepositoryImpl } from '$features/league/data/repositories/league.repository.impl';
import {
	GetCurrentLeagueBoardUseCase,
	GetLeagueAdminMembersUseCase,
	GetLeagueHistoryUseCase,
	GetLeagueTiersUseCase,
	ModerateLeagueMemberUseCase,
	SetLeagueParticipationUseCase
} from '$features/league/domain/usecases/league.usecase';

const leagueRepository = new LeagueRepositoryImpl(requestFetch);
const leagueAdminRepository = new LeagueAdminRepositoryImpl(requestFetch);

export const getCurrentLeagueBoardUseCase = new GetCurrentLeagueBoardUseCase(leagueRepository);
export const getLeagueTiersUseCase = new GetLeagueTiersUseCase(leagueRepository);
export const getLeagueHistoryUseCase = new GetLeagueHistoryUseCase(leagueRepository);
export const setLeagueParticipationUseCase = new SetLeagueParticipationUseCase(leagueRepository);

export const getLeagueAdminMembersUseCase = new GetLeagueAdminMembersUseCase(leagueAdminRepository);
export const moderateLeagueMemberUseCase = new ModerateLeagueMemberUseCase(leagueAdminRepository);
