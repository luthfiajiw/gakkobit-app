import { describe, expect, it, vi } from 'vitest';
import { KanjiApiError } from '../../domain/entities/kanji.entity';
import { KanjiSource } from './kanji.source';

function sourceWith(response: Response) {
	const fetch = vi.fn<typeof globalThis.fetch>().mockResolvedValue(response);
	return { source: new KanjiSource(fetch), fetch };
}

describe('KanjiSource', () => {
	it('fetches paginated published kanji from GET /api/v1/kanji', async () => {
		const mockData = [
			{
				id: 'k-1',
				character: '水',
				level: 'N5',
				order_index: 1,
				meanings_id: ['air'],
				onyomi: ['スイ'],
				kunyomi: ['みず'],
				stroke_count: 4,
				radical: { id: 85, character: '水', name_id: 'air', stroke_count: 4 },
				frequency: 223,
				has_stroke_data: true
			}
		];
		const mockMeta = { page: 1, limit: 24, total: 1, total_pages: 1 };
		const { source, fetch } = sourceWith(
			Response.json({ success: true, data: mockData, meta: mockMeta })
		);

		const result = await source.list({ level: 'N5', search: 'air', page: 1, limit: 24 });

		expect(result).toEqual({ items: mockData, meta: mockMeta });
		expect(fetch).toHaveBeenCalledWith(
			'/api/v1/kanji?level=N5&search=air&page=1&limit=24',
			expect.any(Object)
		);
	});

	it('fetches automatic 20-kanji SRS sets from GET /api/v1/kanji/sets', async () => {
		const mockSets = [
			{
				set_id: 'set-1',
				level: 'N5',
				set_number: 1,
				title: 'Kanji N5 — Set 1',
				kanji_count: 20,
				kanji_preview: [{ id: 'k-1', character: '水', meanings_id: ['air'] }],
				enrolled: false,
				enrolled_at: null,
				total_cards: 0,
				new_cards: 0,
				learning_cards: 0,
				review_cards: 0,
				mastered_cards: 0,
				due_cards: 0
			}
		];
		const { source, fetch } = sourceWith(Response.json({ success: true, data: mockSets }));

		const result = await source.listSets('N5');

		expect(result).toEqual(mockSets);
		expect(fetch).toHaveBeenCalledWith('/api/v1/kanji/sets?level=N5', expect.any(Object));
	});

	it('fetches published kanji detail from GET /api/v1/kanji/:id', async () => {
		const mockDetail = {
			id: 'k-1',
			character: '水',
			level: 'N5',
			order_index: 1,
			meanings_id: ['air'],
			onyomi: ['スイ'],
			kunyomi: ['みず'],
			stroke_count: 4,
			has_stroke_data: true,
			kotoba_examples: [],
			manual_examples: [],
			created_at: '2026-05-10T10:00:00Z',
			updated_at: '2026-05-10T10:00:00Z'
		};
		const { source, fetch } = sourceWith(Response.json({ success: true, data: mockDetail }));

		const result = await source.getDetail('k-1');

		expect(result).toEqual(mockDetail);
		expect(fetch).toHaveBeenCalledWith('/api/v1/kanji/k-1', expect.any(Object));
	});

	it('updates admin kanji via PUT /api/v1/admin/kanji/:id and preserves field_errors on 400', async () => {
		const payload = {
			level: 'N5',
			order_index: 1,
			meanings_id: [],
			onyomi: ['スイ'],
			kunyomi: ['みず'],
			is_published: true,
			version: 1,
			manual_examples: []
		};
		const { source } = sourceWith(
			Response.json(
				{
					success: false,
					error: 'periksa kembali kolom yang ditandai',
					field_errors: {
						meanings_id: 'Arti bahasa Indonesia wajib diisi sebelum mempublikasikan kanji.'
					}
				},
				{ status: 400 }
			)
		);

		try {
			await source.updateAdmin('k-1', payload);
			expect.fail('Expected KanjiApiError to be thrown');
		} catch (cause) {
			expect(cause).toBeInstanceOf(KanjiApiError);
			const err = cause as KanjiApiError;
			expect(err.status).toBe(400);
			expect(err.fieldErrors.meanings_id).toContain('wajib diisi');
		}
	});

	it('updates radical name via PUT /api/v1/admin/kanji/radicals/:id', async () => {
		const mockRadical = { id: 85, character: '水', name_id: 'air', stroke_count: 4 };
		const { source, fetch } = sourceWith(Response.json({ success: true, data: mockRadical }));

		const result = await source.updateRadical(85, { name_id: 'air' });

		expect(result).toEqual(mockRadical);
		expect(fetch).toHaveBeenCalledWith(
			'/api/v1/admin/kanji/radicals/85',
			expect.objectContaining({
				method: 'PUT',
				body: JSON.stringify({ name_id: 'air' })
			})
		);
	});
});
