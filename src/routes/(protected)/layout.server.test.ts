import { describe, expect, it, vi } from 'vitest';
import { load } from './+layout.server';

const getSummary = vi.hoisted(() => vi.fn());
const execPublicLevels = vi.hoisted(() => vi.fn());

vi.mock('$env/dynamic/private', () => ({ env: {} }));
vi.mock('$dependencies/srs.dependency', () => ({ getSrsSummaryUseCase: { exec: getSummary } }));
vi.mock('$dependencies/course.dependency', () => ({
	getPublicLevelsUseCase: { exec: execPublicLevels }
}));

function makeEvent(urlStr: string, locals: App.Locals) {
	return {
		url: new URL(urlStr),
		locals,
		cookies: { get: vi.fn(() => undefined) }
	} as unknown as Parameters<typeof load>[0];
}

describe('(protected)/+layout.server.ts', () => {
	it('redirects unauthenticated users to /signin with safe redirectTo', async () => {
		const event = makeEvent('https://app.example.test/courses?tab=n5', {
			user: null,
			session: null
		});
		await expect(load(event)).rejects.toMatchObject({
			status: 303,
			location: '/signin?redirectTo=%2Fcourses%3Ftab%3Dn5'
		});
	});

	it('redirects to /signin if upstream refresh invalidates locals during layout load', async () => {
		const locals: App.Locals = {
			user: { id: 'u1', email: 'u@example.test', display_name: 'User', role: 'User' },
			session: {
				id: 's1',
				accessToken: 'expired',
				accessTokenExpiresAt: '2000-01-01T00:00:00Z',
				refreshToken: 'revoked',
				refreshTokenExpiresAt: '2099-01-01T00:00:00Z'
			}
		};
		getSummary.mockImplementationOnce(async () => {
			locals.user = null;
			locals.session = null;
			throw new Error('Unauthorized');
		});
		execPublicLevels.mockResolvedValueOnce([]);

		const event = makeEvent('https://app.example.test/dashboard', locals);
		await expect(load(event)).rejects.toMatchObject({
			status: 303,
			location: '/signin?redirectTo=%2Fdashboard'
		});
	});

	it('returns user and layout data when session remains valid', async () => {
		const user = { id: 'u1', email: 'u@example.test', display_name: 'User', role: 'User' as const };
		const locals: App.Locals = {
			user,
			session: {
				id: 's1',
				accessToken: 'valid',
				accessTokenExpiresAt: '2099-01-01T00:00:00Z',
				refreshToken: 'valid-refresh',
				refreshTokenExpiresAt: '2099-02-01T00:00:00Z'
			}
		};
		getSummary.mockResolvedValueOnce({ due_count: 5 });
		execPublicLevels.mockResolvedValueOnce([{ code: 'n5', order_index: 1 }]);

		const result = await load(makeEvent('https://app.example.test/dashboard', locals));
		expect(result).toMatchObject({
			user,
			srsSummary: { due_count: 5 },
			activeLevels: ['N5']
		});
	});
});
