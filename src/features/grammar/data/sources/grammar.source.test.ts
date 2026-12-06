import { describe, expect, it, vi } from 'vitest';
import { GrammarApiError } from '../../domain/entities/grammar.entity';
import { GrammarSource } from './grammar.source';

function sourceWith(response: Response) {
	const fetch = vi.fn<typeof globalThis.fetch>().mockResolvedValue(response);
	return { source: new GrammarSource(fetch), fetch };
}

describe('GrammarSource', () => {
	it('fetches published topics from GET /api/v1/grammar/topics', async () => {
		const mockTopics = [
			{
				id: 't-1',
				title: 'Izin & Larangan',
				description: 'Pola izin N5',
				level: 'N5',
				order_index: 1,
				point_count: 3,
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
		const { source, fetch } = sourceWith(Response.json({ success: true, data: mockTopics }));

		const result = await source.listTopics({ level: 'N5', search: 'Izin' });

		expect(result).toEqual(mockTopics);
		expect(fetch).toHaveBeenCalledWith(
			'/api/v1/grammar/topics?level=N5&search=Izin',
			expect.any(Object)
		);
	});

	it('fetches grammar point detail from GET /api/v1/grammar/points/:id', async () => {
		const mockPoint = {
			id: 'p-1',
			topic_id: 't-1',
			topic_title: 'Izin & Larangan',
			level: 'N5',
			pattern: '〜てもいい',
			meaning_short: 'Boleh melakukan ...',
			formula: ['KK bentuk て + もいい'],
			explanation_html: '<p>Penjelasan</p>',
			notes_html: '',
			order_index: 1,
			examples: [],
			related_points: [],
			created_at: '2026-05-10T10:00:00Z',
			updated_at: '2026-05-10T10:00:00Z'
		};
		const { source, fetch } = sourceWith(Response.json({ success: true, data: mockPoint }));

		const result = await source.getPointDetail('p-1');

		expect(result).toEqual(mockPoint);
		expect(fetch).toHaveBeenCalledWith('/api/v1/grammar/points/p-1', expect.any(Object));
	});

	it('creates admin topic via POST /api/v1/admin/grammar/topics and preserves field_errors on 400', async () => {
		const payload = {
			title: '',
			description: '',
			level: 'N5',
			order_index: 1,
			is_published: false
		};
		const { source } = sourceWith(
			Response.json(
				{
					success: false,
					error: 'periksa kembali kolom yang ditandai',
					field_errors: { title: 'Judul topik wajib diisi, maksimal 160 karakter.' }
				},
				{ status: 400 }
			)
		);

		try {
			await source.createAdminTopic(payload);
			expect.fail('Expected GrammarApiError');
		} catch (cause) {
			expect(cause).toBeInstanceOf(GrammarApiError);
			const err = cause as GrammarApiError;
			expect(err.status).toBe(400);
			expect(err.fieldErrors.title).toContain('wajib diisi');
		}
	});

	it('updates admin grammar point via PUT /api/v1/admin/grammar/points/:id', async () => {
		const payload = {
			topic_id: 't-1',
			level: 'N5',
			pattern: '〜てもいい',
			meaning_short: 'Boleh',
			formula: ['KK bentuk て + もいい'],
			explanation_html: '<p>Ok</p>',
			notes_html: '',
			related_point_ids: [],
			order_index: 1,
			is_published: true,
			version: 2,
			examples: []
		};
		const mockUpdated = { ...payload, id: 'p-1', version: 3 };
		const { source, fetch } = sourceWith(Response.json({ success: true, data: mockUpdated }));

		const result = await source.updateAdminPoint('p-1', payload);

		expect(result.version).toBe(3);
		expect(fetch).toHaveBeenCalledWith(
			'/api/v1/admin/grammar/points/p-1',
			expect.objectContaining({
				method: 'PUT',
				body: JSON.stringify(payload)
			})
		);
	});
});
