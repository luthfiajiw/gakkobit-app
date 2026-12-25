import { describe, expect, it, vi } from 'vitest';
import { LearningPathRepositoryImpl } from './belajar-path.repository';

describe('LearningPathRepositoryImpl', () => {
	it('requests learning path and activity mutations via injected fetcher', async () => {
		const fetcher = vi
			.fn<typeof globalThis.fetch>()
			.mockResolvedValueOnce(Response.json({ success: true, data: { course_id: 'c1', courses: [] } }))
			.mockResolvedValueOnce(Response.json({ success: true, data: { added: 4 } }));
		const repo = new LearningPathRepositoryImpl(fetcher);

		await expect(repo.path('c1')).resolves.toMatchObject({ course_id: 'c1' });
		await expect(repo.enroll('act-1')).resolves.toEqual({ added: 4 });
		expect(fetcher.mock.calls[0][0]).toBe('/api/v1/courses/c1/learning-path');
		expect(fetcher.mock.calls[1][0]).toBe('/api/v1/learning-activities/act-1/srs');
		expect(fetcher.mock.calls[1][1]?.method).toBe('POST');
	});
});
