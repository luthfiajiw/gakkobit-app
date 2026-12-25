import { beforeEach, describe, expect, it, vi } from 'vitest';
import { load } from './+page.server';

const listShadowingMock = vi.hoisted(() => vi.fn());
const getQuotaMock = vi.hoisted(() => vi.fn());

vi.mock('$dependencies/speaking.dependency', () => ({
	listShadowingItemsUseCase: { exec: listShadowingMock },
	getSpeakingQuotaUseCase: { exec: getQuotaMock }
}));

function makeEvent(urlString: string, activeLevels: string[]) {
	return {
		url: new URL(urlString),
		parent: async () => ({ activeLevels })
	} as unknown as Parameters<typeof load>[0];
}

describe('shadowing +page.server', () => {
	beforeEach(() => {
		listShadowingMock.mockReset();
		getQuotaMock.mockReset();
		listShadowingMock.mockResolvedValue({
			items: [],
			meta: { page: 1, limit: 12, total: 0, total_pages: 1 }
		});
		getQuotaMock.mockResolvedValue({
			daily_limit: 20,
			used_today: 0,
			remaining: 20,
			max_duration_seconds: 15
		});
	});

	it('defaults to all when ?level is omitted', async () => {
		const res = (await load(makeEvent('http://localhost/shadowing', ['N5', 'N4']))) as Record<
			string,
			unknown
		>;

		expect(res.selectedLevel).toBe('all');
		expect(listShadowingMock).toHaveBeenCalledWith(expect.objectContaining({ level: undefined }));
	});

	it('redirects without level param when ?level points to an inactive level', async () => {
		await expect(
			load(makeEvent('http://localhost/shadowing?level=N4&source=kotoba&page=2', ['N5']))
		).rejects.toMatchObject({
			status: 303,
			location: '/shadowing?source=kotoba'
		});
		expect(listShadowingMock).not.toHaveBeenCalled();
	});

	it('skips API calls when no active levels exist', async () => {
		const res = (await load(makeEvent('http://localhost/shadowing', []))) as Record<
			string,
			unknown
		>;

		expect(res.selectedLevel).toBe('all');
		expect(res.items).toEqual([]);
		expect(listShadowingMock).not.toHaveBeenCalled();
		expect(getQuotaMock).not.toHaveBeenCalled();
	});
});
