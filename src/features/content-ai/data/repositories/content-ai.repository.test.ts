import { describe, expect, it, vi } from 'vitest';
import { ContentAiRepositoryImpl } from './content-ai.repository.impl';

describe('ContentAiRepositoryImpl', () => {
	it('lists AI jobs, gets usage, and deletes a job via injected fetcher', async () => {
		const fetcher = vi
			.fn<typeof globalThis.fetch>()
			.mockResolvedValueOnce(Response.json({ success: true, data: [{ id: 'job-1' }] }))
			.mockResolvedValueOnce(Response.json({ success: true, data: [{ feature: 'kanji' }] }))
			.mockResolvedValueOnce(new Response(null, { status: 204 }));
		const repo = new ContentAiRepositoryImpl(fetcher);

		await expect(repo.listJobs()).resolves.toEqual([{ id: 'job-1' }]);
		await expect(repo.getUsage(7)).resolves.toEqual([{ feature: 'kanji' }]);
		await expect(repo.deleteJob('job-1')).resolves.toBeUndefined();

		expect(fetcher.mock.calls[0][0]).toBe('/api/v1/admin/ai/jobs');
		expect(fetcher.mock.calls[1][0]).toBe('/api/v1/admin/ai/usage?days=7');
		expect(fetcher.mock.calls[2][0]).toBe('/api/v1/admin/ai/jobs/job-1');
		expect(fetcher.mock.calls[2][1]?.method).toBe('DELETE');
	});
});
