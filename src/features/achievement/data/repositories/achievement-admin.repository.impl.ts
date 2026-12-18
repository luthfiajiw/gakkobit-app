import { jsonRequest, v4Request } from '$lib/api/v4-request';
import type { Achievement } from '../../domain/entities/achievement.entity';

export const achievementAdminRepository = {
	list: () => v4Request<Achievement[]>('/admin/achievements'),
	targets: (code: string, targets: number[], reason: string) =>
		v4Request<null>(`/admin/achievements/${encodeURIComponent(code)}`, jsonRequest('PATCH', { targets, reason }))
};
