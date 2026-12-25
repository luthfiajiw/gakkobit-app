import { beforeEach, describe, expect, it, vi } from 'vitest';
import { load } from './+page.server';

const listMock = vi.hoisted(() => vi.fn());
const listSetsMock = vi.hoisted(() => vi.fn());

vi.mock('$dependencies/kanji.dependency', () => ({
	listKanjiUseCase: { exec: listMock },
	listKanjiSetsUseCase: { exec: listSetsMock }
}));

function makeEvent(urlString: string, activeLevels: string[]) {
	return {
		url: new URL(urlString),
		parent: async () => ({ activeLevels })
	} as unknown as Parameters<typeof load>[0];
}

describe('kanji +page.server', () => {
	beforeEach(() => {
		listMock.mockReset();
		listSetsMock.mockReset();
		listMock.mockResolvedValue({
			items: [],
			meta: { page: 1, limit: 24, total: 0, total_pages: 1 }
		});
		listSetsMock.mockResolvedValue([]);
	});

	it('defaults to the first active level when ?level is omitted', async () => {
		const res = (await load(makeEvent('http://localhost/kanji', ['N3', 'N2']))) as Record<
			string,
			unknown
		>;

		expect(res.selectedLevel).toBe('N3');
		expect(listMock).toHaveBeenCalledWith(expect.objectContaining({ level: 'N3' }));
		expect(listSetsMock).toHaveBeenCalledWith('N3');
	});

	it('redirects to the first active level when ?level points to an inactive level', async () => {
		await expect(
			load(makeEvent('http://localhost/kanji?level=N4&page=3', ['N5']))
		).rejects.toMatchObject({
			status: 303,
			location: '/kanji?level=N5'
		});
		expect(listMock).not.toHaveBeenCalled();
	});

	it('skips API calls and returns selectedLevel null when no active levels exist', async () => {
		const res = (await load(makeEvent('http://localhost/kanji?level=N5', []))) as Record<
			string,
			unknown
		>;

		expect(res.selectedLevel).toBeNull();
		expect(res.items).toEqual([]);
		expect(res.sets).toEqual([]);
		expect(listMock).not.toHaveBeenCalled();
		expect(listSetsMock).not.toHaveBeenCalled();
	});
});
