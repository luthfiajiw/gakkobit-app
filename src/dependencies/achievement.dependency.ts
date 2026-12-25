import { requestFetch } from '#request-fetch';
import { AchievementAdminRepositoryImpl } from '$features/achievement/data/repositories/achievement-admin.repository.impl';
import { AchievementRepositoryImpl } from '$features/achievement/data/repositories/achievement.repository.impl';
import {
	AcknowledgeAchievementsUseCase,
	GetAchievementAdminListUseCase,
	GetAchievementsUseCase,
	GetUnseenAchievementsUseCase,
	UpdateAchievementAdminTargetsUseCase,
	UpdateAchievementShowcaseUseCase
} from '$features/achievement/domain/usecases/achievement.usecase';

const achievementRepository = new AchievementRepositoryImpl(requestFetch);
const achievementAdminRepository = new AchievementAdminRepositoryImpl(requestFetch);

export const getAchievementsUseCase = new GetAchievementsUseCase(achievementRepository);
export const getUnseenAchievementsUseCase = new GetUnseenAchievementsUseCase(achievementRepository);
export const acknowledgeAchievementsUseCase = new AcknowledgeAchievementsUseCase(
	achievementRepository
);
export const updateAchievementShowcaseUseCase = new UpdateAchievementShowcaseUseCase(
	achievementRepository
);
export const getAchievementAdminListUseCase = new GetAchievementAdminListUseCase(
	achievementAdminRepository
);
export const updateAchievementAdminTargetsUseCase = new UpdateAchievementAdminTargetsUseCase(
	achievementAdminRepository
);
