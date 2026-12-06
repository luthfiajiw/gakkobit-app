import { describe, expect, it, vi } from 'vitest';
import { ReadingApiError } from '../../domain/entities/reading.entity';
import { ReadingSource } from './reading.source';

function sourceWith(response: Response) {
	const fetch = vi.fn<typeof globalThis.fetch>().mockResolvedValue(response);
	return { source: new ReadingSource(fetch), fetch };
}

describe('ReadingSource', () => {
	it('fetches paginated published readings from GET /api/v1/readings', async () => {
		const mockData = [
			{
				id: 'r-1',
				title: 'Belajar Bahasa Jepang',
				level: 'N5',
				order_index: 1,
				char_count: 15,
				paragraph_count: 2,
				question_count: 2,
				completed_ever: true,
				completed_today: false
			}
		];
		const mockMeta = { page: 1, limit: 12, total: 1, total_pages: 1 };
		const { source, fetch } = sourceWith(
			Response.json({ success: true, data: mockData, meta: mockMeta })
		);

		const result = await source.list({ level: 'N5', search: 'Jepang', page: 1, limit: 12 });

		expect(result).toEqual({ items: mockData, meta: mockMeta });
		expect(fetch).toHaveBeenCalledWith(
			'/api/v1/readings?level=N5&search=Jepang&page=1&limit=12',
			expect.any(Object)
		);
	});

	it('previews tokenization via POST /api/v1/admin/readings/preview', async () => {
		const payload = {
			body_raw: '日本語を勉強します。',
			token_overrides: [{ paragraph: 0, sentence: 0, token: 0, gloss_id: 'bahasa Jepang' }]
		};
		const mockPreview = {
			annotation: { paragraphs: [] },
			token_overrides: payload.token_overrides,
			char_count: 10,
			paragraph_count: 1
		};
		const { source, fetch } = sourceWith(Response.json({ success: true, data: mockPreview }));

		const result = await source.previewAdmin(payload);

		expect(result).toEqual(mockPreview);
		expect(fetch).toHaveBeenCalledWith(
			'/api/v1/admin/readings/preview',
			expect.objectContaining({
				method: 'POST',
				body: JSON.stringify(payload)
			})
		);
	});

	it('preserves field_errors on 400 when updating admin reading', async () => {
		const { source } = sourceWith(
			Response.json(
				{
					success: false,
					error: 'periksa kembali kolom yang ditandai',
					field_errors: { title: 'Judul bacaan wajib diisi, maksimal 160 karakter.' }
				},
				{ status: 400 }
			)
		);

		try {
			await source.updateAdmin('r-1', {
				title: '',
				level: 'N5',
				order_index: 1,
				body_raw: '日本語。',
				translations: [],
				questions: [],
				is_published: false,
				version: 1
			});
			expect.fail('Expected ReadingApiError');
		} catch (cause) {
			expect(cause).toBeInstanceOf(ReadingApiError);
			const err = cause as ReadingApiError;
			expect(err.status).toBe(400);
			expect(err.fieldErrors.title).toContain('wajib diisi');
		}
	});
});
