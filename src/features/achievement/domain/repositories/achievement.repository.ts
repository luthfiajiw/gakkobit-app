import type { Achievement, AchievementAward } from '../entities/achievement.entity';

export interface AchievementRepository {
	list(): Promise<Achievement[]>;
	unseen(): Promise<Achievement[]>;
	acknowledge(awards: Pick<AchievementAward, 'code' | 'tier'>[]): Promise<null>;
	showcase(codes: string[]): Promise<string[]>;
}

export interface AchievementAdminRepository {
	list(): Promise<Achievement[]>;
	updateTargets(code: string, targets: number[], reason: string): Promise<null>;
}
