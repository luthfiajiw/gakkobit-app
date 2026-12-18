import { jsonRequest, v4Request } from '$lib/api/v4-request';
import type { Achievement, AchievementAward } from '../../domain/entities/achievement.entity';
export const achievementRepository = {
	list: () => v4Request<Achievement[]>('/achievements'),
	unseen: () => v4Request<Achievement[]>('/achievements/unseen'),
	acknowledge: (awards: Pick<AchievementAward, 'code' | 'tier'>[]) =>
		v4Request<null>('/achievements/acknowledge', jsonRequest('POST', { awards })),
	showcase: (codes: string[]) =>
		v4Request<string[]>('/achievements/showcase', jsonRequest('PUT', { codes }))
};
