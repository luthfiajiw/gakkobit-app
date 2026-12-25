import { describe, expect, it, vi } from 'vitest';
import { AchievementAdminRepositoryImpl } from './achievement-admin.repository.impl';
import { AchievementRepositoryImpl } from './achievement.repository.impl';

describe('AchievementRepositoryImpl & AchievementAdminRepositoryImpl', () => {
	it('calls student achievement endpoints via injected fetcher', async () => {
		const fetcher = vi
			.fn<typeof globalThis.fetch>()
			.mockResolvedValueOnce(Response.json({ success: true, data: [] }))
			.mockResolvedValueOnce(Response.json({ success: true, data: ['first'] }));
		const repo = new AchievementRepositoryImpl(fetcher);

		await expect(repo.list()).resolves.toEqual([]);
		await expect(repo.showcase(['first'])).resolves.toEqual(['first']);
		expect(fetcher.mock.calls[0][0]).toBe('/api/v1/achievements');
		expect(fetcher.mock.calls[1][0]).toBe('/api/v1/achievements/showcase');
		expect(fetcher.mock.calls[1][1]?.method).toBe('PUT');
	});

	it('updates achievement targets through admin endpoint', async () => {
		const fetcher = vi
			.fn<typeof globalThis.fetch>()
			.mockResolvedValue(Response.json({ success: true, data: null }));
		const repo = new AchievementAdminRepositoryImpl(fetcher);

		await repo.updateTargets('streak/daily', [3, 7, 14, 30], 'adjust');
		expect(fetcher.mock.calls[0][0]).toBe('/api/v1/admin/achievements/streak%2Fdaily');
		expect(fetcher.mock.calls[0][1]?.method).toBe('PATCH');
	});
});
