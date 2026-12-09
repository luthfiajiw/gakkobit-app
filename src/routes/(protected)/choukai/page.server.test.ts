import { beforeEach, describe, expect, it, vi } from 'vitest';
import { load } from './+page.server';

const listSetsMock = vi.hoisted(() => vi.fn());

vi.mock('$dependencies/listening.dependency', () => ({
	listeningRepository: {
		listSets: listSetsMock
	}
}));

function makeEvent(urlString: string, activeLevels: string[]) {
	return {
		url: new URL(urlString),
		parent: async () => ({ activeLevels })
	} as unknown as Parameters<typeof load>[0];
}

describe('choukai +page.server', () => {
	beforeEach(() => {
		listSetsMock.mockReset();
		listSetsMock.mockResolvedValue({
			items: [],
			meta: { page: 1, limit: 12, total: 0, total_pages: 1 }
		});
	});

	it('defaults to all when ?level is omitted', async () => {
		const res = (await load(makeEvent('http://localhost/choukai', ['N5', 'N4']))) as Record<
			string,
			unknown
		>;

		expect(res.selectedLevel).toBe('all');
		expect(listSetsMock).toHaveBeenCalledWith(expect.objectContaining({ level: undefined }));
	});

	it('redirects without level param when ?level points to an inactive level', async () => {
		await expect(
			load(makeEvent('http://localhost/choukai?level=N4&type=kadai&page=2', ['N5']))
		).rejects.toMatchObject({
			status: 303,
			location: '/choukai?type=kadai'
		});
		expect(listSetsMock).not.toHaveBeenCalled();
	});

	it('skips API calls when no active levels exist', async () => {
		const res = (await load(makeEvent('http://localhost/choukai', []))) as Record<string, unknown>;

		expect(res.selectedLevel).toBe('all');
		expect(res.items).toEqual([]);
		expect(listSetsMock).not.toHaveBeenCalled();
	});
});
