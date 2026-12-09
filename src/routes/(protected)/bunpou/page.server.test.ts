import { beforeEach, describe, expect, it, vi } from 'vitest';
import { load } from './+page.server';

const listTopicsMock = vi.hoisted(() => vi.fn());

vi.mock('$dependencies/grammar.dependency', () => ({
	grammarRepository: {
		listTopics: listTopicsMock
	}
}));

function makeEvent(urlString: string, activeLevels: string[]) {
	return {
		url: new URL(urlString),
		parent: async () => ({ activeLevels })
	} as unknown as Parameters<typeof load>[0];
}

describe('bunpou +page.server', () => {
	beforeEach(() => {
		listTopicsMock.mockReset();
		listTopicsMock.mockResolvedValue([]);
	});

	it('defaults to the first active level when ?level is omitted', async () => {
		const res = (await load(makeEvent('http://localhost/bunpou', ['N4']))) as Record<
			string,
			unknown
		>;

		expect(res.selectedLevel).toBe('N4');
		expect(listTopicsMock).toHaveBeenCalledWith(expect.objectContaining({ level: 'N4' }));
	});

	it('redirects to the first active level when ?level points to an inactive level', async () => {
		await expect(
			load(makeEvent('http://localhost/bunpou?level=N4&search=partikel', ['N5']))
		).rejects.toMatchObject({
			status: 303,
			location: '/bunpou?level=N5&search=partikel'
		});
		expect(listTopicsMock).not.toHaveBeenCalled();
	});

	it('skips API calls and returns selectedLevel null when no active levels exist', async () => {
		const res = (await load(makeEvent('http://localhost/bunpou?level=N5', []))) as Record<
			string,
			unknown
		>;

		expect(res.selectedLevel).toBeNull();
		expect(res.topics).toEqual([]);
		expect(listTopicsMock).not.toHaveBeenCalled();
	});
});
