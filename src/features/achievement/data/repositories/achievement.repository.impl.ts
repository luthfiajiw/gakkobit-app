import { jsonRequest, v4Request } from '$lib/api/v4-request';
import type { Achievement, AchievementAward } from '../../domain/entities/achievement.entity';
import type { AchievementRepository } from '../../domain/repositories/achievement.repository';

export class AchievementRepositoryImpl implements AchievementRepository {
	constructor(private readonly fetcher: typeof fetch) {}

	list(): Promise<Achievement[]> {
		return v4Request<Achievement[]>('/achievements', undefined, this.fetcher);
	}

	unseen(): Promise<Achievement[]> {
		return v4Request<Achievement[]>('/achievements/unseen', undefined, this.fetcher);
	}

	acknowledge(awards: Pick<AchievementAward, 'code' | 'tier'>[]): Promise<null> {
		return v4Request<null>(
			'/achievements/acknowledge',
			jsonRequest('POST', { awards }),
			this.fetcher
		);
	}

	showcase(codes: string[]): Promise<string[]> {
		return v4Request<string[]>(
			'/achievements/showcase',
			jsonRequest('PUT', { codes }),
			this.fetcher
		);
	}
}
