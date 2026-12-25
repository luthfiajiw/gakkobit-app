import { describe, expect, it, vi } from 'vitest';
import { UserSocialRepositoryImpl } from './user-social.repository.impl';

describe('UserSocialRepositoryImpl', () => {
	it('reads and updates social settings and fetches public profiles via injected fetcher', async () => {
		const settings = {
			username: 'tanaka',
			is_public: true,
			show_xp: true,
			show_streak: false,
			show_badges: true
		};
		const fetcher = vi
			.fn<typeof globalThis.fetch>()
			.mockResolvedValueOnce(Response.json({ success: true, data: settings }))
			.mockResolvedValueOnce(Response.json({ success: true, data: settings }))
			.mockResolvedValueOnce(Response.json({ success: true, data: { username: 'tanaka' } }));
		const repo = new UserSocialRepositoryImpl(fetcher);

		await expect(repo.getSettings()).resolves.toEqual(settings);
		await expect(repo.saveSettings(settings)).resolves.toEqual(settings);
		await expect(repo.getPublicProfile('tanaka')).resolves.toMatchObject({ username: 'tanaka' });
		expect(fetcher.mock.calls[1][1]?.method).toBe('PUT');
		expect(fetcher.mock.calls[2][0]).toBe('/api/v1/profiles/tanaka');
	});
});
