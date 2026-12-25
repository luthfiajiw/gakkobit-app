import { beforeEach, describe, expect, it, vi } from 'vitest';
import { load } from './+page.server';

const listPaginatedMock = vi.hoisted(() => vi.fn());

vi.mock('$dependencies/kotoba.dependency', () => ({
	listKotobaTopicsPaginatedUseCase: { exec: listPaginatedMock }
}));

vi.mock('$app/paths', () => ({
	resolve: (path: string) => path
}));

function makeEvent(urlString: string, activeLevels: string[]) {
	return {
		depends: vi.fn(),
		url: new URL(urlString),
		parent: async () => ({ activeLevels })
	} as unknown as Parameters<typeof load>[0];
}

describe('kotoba +page.server', () => {
	beforeEach(() => {
		listPaginatedMock.mockReset();
		listPaginatedMock.mockResolvedValue({
			items: [],
			meta: { page: 1, limit: 12, total: 0, total_pages: 1 }
		});
	});

	it('defaults to the first active level when ?level is omitted', async () => {
		const res = (await load(makeEvent('http://localhost/kotoba', ['N4', 'N3']))) as Record<
			string,
			unknown
		>;

		expect(res.selectedLevel).toBe('N4');
		expect(listPaginatedMock).toHaveBeenCalledWith(
			false,
			expect.objectContaining({ level: 'N4' })
		);
	});

	it('redirects to the first active level when ?level points to an inactive level', async () => {
		await expect(
			load(makeEvent('http://localhost/kotoba?level=N4&search=makan&page=2', ['N5']))
		).rejects.toMatchObject({
			status: 303,
			location: '/kotoba?level=N5&search=makan'
		});
		expect(listPaginatedMock).not.toHaveBeenCalled();
	});

	it('skips API calls and returns selectedLevel null when no active levels exist', async () => {
		const res = (await load(makeEvent('http://localhost/kotoba?level=N5', []))) as Record<
			string,
			unknown
		>;

		expect(res.selectedLevel).toBeNull();
		expect(res.topics).toEqual([]);
		expect(listPaginatedMock).not.toHaveBeenCalled();
	});
});
