import { beforeEach, describe, expect, it, vi } from 'vitest';
import { load } from './+page.server';

const listMock = vi.hoisted(() => vi.fn());

vi.mock('$dependencies/reading.dependency', () => ({
	readingRepository: {
		list: listMock
	}
}));

function makeEvent(urlString: string, activeLevels: string[]) {
	return {
		url: new URL(urlString),
		parent: async () => ({ activeLevels })
	} as unknown as Parameters<typeof load>[0];
}

describe('dokkai +page.server', () => {
	beforeEach(() => {
		listMock.mockReset();
		listMock.mockResolvedValue({
			items: [],
			meta: { page: 1, limit: 12, total: 0, total_pages: 1 }
		});
	});

	it('defaults to the first active level when ?level is omitted', async () => {
		const res = (await load(makeEvent('http://localhost/dokkai', ['N3']))) as Record<
			string,
			unknown
		>;

		expect(res.selectedLevel).toBe('N3');
		expect(listMock).toHaveBeenCalledWith(expect.objectContaining({ level: 'N3' }));
	});

	it('redirects to the first active level when ?level points to an inactive level', async () => {
		await expect(
			load(makeEvent('http://localhost/dokkai?level=N4&page=2', ['N5']))
		).rejects.toMatchObject({
			status: 303,
			location: '/dokkai?level=N5'
		});
		expect(listMock).not.toHaveBeenCalled();
	});

	it('skips API calls and returns selectedLevel null when no active levels exist', async () => {
		const res = (await load(makeEvent('http://localhost/dokkai?level=N5', []))) as Record<
			string,
			unknown
		>;

		expect(res.selectedLevel).toBeNull();
		expect(res.items).toEqual([]);
		expect(listMock).not.toHaveBeenCalled();
	});
});
