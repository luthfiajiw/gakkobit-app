import { jsonRequest, v4Request } from '$lib/api/v4-request';
import type { Achievement } from '../../domain/entities/achievement.entity';
import type { AchievementAdminRepository } from '../../domain/repositories/achievement.repository';

export class AchievementAdminRepositoryImpl implements AchievementAdminRepository {
	constructor(private readonly fetcher: typeof fetch) {}

	list(): Promise<Achievement[]> {
		return v4Request<Achievement[]>('/admin/achievements', undefined, this.fetcher);
	}

	updateTargets(code: string, targets: number[], reason: string): Promise<null> {
		return v4Request<null>(
			`/admin/achievements/${encodeURIComponent(code)}`,
			jsonRequest('PATCH', { targets, reason }),
			this.fetcher
		);
	}
}
