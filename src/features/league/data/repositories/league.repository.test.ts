import { describe, expect, it, vi } from 'vitest';
import { LeagueAdminRepositoryImpl } from './league-admin.repository.impl';
import { LeagueRepositoryImpl } from './league.repository.impl';

describe('LeagueRepositoryImpl & LeagueAdminRepositoryImpl', () => {
	it('loads tiers and updates participation via injected fetcher', async () => {
		const fetcher = vi
			.fn<typeof globalThis.fetch>()
			.mockResolvedValueOnce(Response.json({ success: true, data: ['Bronze', 'Silver'] }))
			.mockResolvedValueOnce(Response.json({ success: true, data: { enabled: true } }));
		const repo = new LeagueRepositoryImpl(fetcher);

		await expect(repo.tiers()).resolves.toEqual(['Bronze', 'Silver']);
		await expect(repo.participate(true)).resolves.toMatchObject({ enabled: true });
		expect(fetcher.mock.calls[1][0]).toBe('/api/v1/leagues/participation');
		expect(fetcher.mock.calls[1][1]?.method).toBe('PUT');
	});

	it('queries flagged memberships and moderates members', async () => {
		const fetcher = vi
			.fn<typeof globalThis.fetch>()
			.mockResolvedValueOnce(Response.json({ success: true, data: { items: [], meta: {} } }))
			.mockResolvedValueOnce(Response.json({ success: true, data: null }));
		const repo = new LeagueAdminRepositoryImpl(fetcher);

		await repo.list(new URLSearchParams({ page: '1' }), true);
		expect(fetcher.mock.calls[0][0]).toBe('/api/v1/admin/leagues/flags?page=1');

		await repo.moderate('user-1', 'spam', null);
		expect(fetcher.mock.calls[1][0]).toBe('/api/v1/admin/leagues/memberships/user-1/moderate');
		expect(JSON.parse(String(fetcher.mock.calls[1][1]?.body))).toEqual({
			reason: 'spam',
			disqualify: true,
			xp_delta: null
		});
	});
});
