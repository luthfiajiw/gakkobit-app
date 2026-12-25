import type { Achievement, AchievementAward } from '../entities/achievement.entity';
import type {
	AchievementAdminRepository,
	AchievementRepository
} from '../repositories/achievement.repository';

export class GetAchievementsUseCase {
	constructor(private readonly repository: AchievementRepository) {}
	exec(): Promise<Achievement[]> {
		return this.repository.list();
	}
}

export class GetUnseenAchievementsUseCase {
	constructor(private readonly repository: AchievementRepository) {}
	exec(): Promise<Achievement[]> {
		return this.repository.unseen();
	}
}

export class AcknowledgeAchievementsUseCase {
	constructor(private readonly repository: AchievementRepository) {}
	exec(awards: Pick<AchievementAward, 'code' | 'tier'>[]): Promise<null> {
		return this.repository.acknowledge(awards);
	}
}

export class UpdateAchievementShowcaseUseCase {
	constructor(private readonly repository: AchievementRepository) {}
	exec(codes: string[]): Promise<string[]> {
		return this.repository.showcase(codes);
	}
}

export class GetAchievementAdminListUseCase {
	constructor(private readonly repository: AchievementAdminRepository) {}
	exec(): Promise<Achievement[]> {
		return this.repository.list();
	}
}

export class UpdateAchievementAdminTargetsUseCase {
	constructor(private readonly repository: AchievementAdminRepository) {}
	exec(code: string, targets: number[], reason: string): Promise<null> {
		return this.repository.updateTargets(code, targets, reason);
	}
}
