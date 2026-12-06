import { describe, expect, it, vi } from 'vitest';
import { ListeningApiError } from '../../domain/entities/listening.entity';
import { ListeningSource } from './listening.source';

function jsonResponse(body: unknown, status = 200): Response {
	return new Response(JSON.stringify(body), {
		status,
		headers: { 'Content-Type': 'application/json' }
	});
}

describe('ListeningSource', () => {
	it('lists student sets with query filters and pagination meta', async () => {
		const fetcher = vi.fn<typeof fetch>().mockResolvedValue(
			jsonResponse({
				success: true,
				data: [
					{
						id: 'set-1',
						title: 'N5 Kadai 1',
						description: '',
						level: 'N5',
						item_type: 'kadai',
						order_index: 1,
						item_count: 3,
						best_score: 100,
						attempts_count: 2,
						completed_today: true
					}
				],
				meta: { page: 2, limit: 12, total: 15, total_pages: 2 }
			})
		);
		const source = new ListeningSource(fetcher);
		const res = await source.listSets({
			level: 'N5',
			type: 'kadai',
			search: 'stasiun',
			page: 2,
			limit: 12
		});

		expect(fetcher).toHaveBeenCalledWith(
			'/api/v1/listening/sets?level=N5&type=kadai&search=stasiun&page=2&limit=12',
			expect.objectContaining({ credentials: 'same-origin' })
		);
		expect(res.items).toHaveLength(1);
		expect(res.meta.total).toBe(15);
	});

	it('calls startAttempt, answerPracticeItem, and submitAttempt with JSON bodies', async () => {
		const fetcher = vi
			.fn<typeof fetch>()
			.mockResolvedValueOnce(
				jsonResponse({ success: true, data: { attempt_id: 'att-1', mode: 'practice', items: [] } }, 201)
			)
			.mockResolvedValueOnce(
				jsonResponse({
					success: true,
					data: {
						item_id: 'item-1',
						selected_index: 1,
						is_correct: true,
						correct_index: 1,
						script: [],
						explanation_html: '<p>OK</p>'
					}
				})
			)
			.mockResolvedValueOnce(
				jsonResponse({
					success: true,
					data: {
						attempt_id: 'att-1',
						score_percent: 100,
						xp_awarded: 2,
						items: []
					}
				})
			);
		const source = new ListeningSource(fetcher);

		await source.startAttempt('set-1', { mode: 'practice' });
		await source.answerPracticeItem('att-1', { item_id: 'item-1', selected_index: 1 });
		await source.submitAttempt('att-1', { answers: [{ item_id: 'item-1', selected_index: 1 }] });

		expect(fetcher).toHaveBeenNthCalledWith(
			1,
			'/api/v1/listening/sets/set-1/attempts',
			expect.objectContaining({
				method: 'POST',
				body: JSON.stringify({ mode: 'practice' })
			})
		);
		expect(fetcher).toHaveBeenNthCalledWith(
			2,
			'/api/v1/listening/attempts/att-1/answer',
			expect.objectContaining({
				method: 'POST',
				body: JSON.stringify({ item_id: 'item-1', selected_index: 1 })
			})
		);
		expect(fetcher).toHaveBeenNthCalledWith(
			3,
			'/api/v1/listening/attempts/att-1/submit',
			expect.objectContaining({
				method: 'POST',
				body: JSON.stringify({ answers: [{ item_id: 'item-1', selected_index: 1 }] })
			})
		);
	});

	it('uploads admin media via multipart FormData without Content-Type application/json', async () => {
		const fetcher = vi.fn<typeof fetch>().mockResolvedValue(
			jsonResponse(
				{
					success: true,
					data: {
						id: 'media-1',
						kind: 'image',
						url: 'https://cdn.example/img.png',
						mime_type: 'image/png',
						size_bytes: 123
					}
				},
				201
			)
		);
		const source = new ListeningSource(fetcher);
		const file = new File([new Uint8Array([137, 80, 78, 71])], 'scene.png', { type: 'image/png' });
		const media = await source.uploadMedia(file);

		expect(media.id).toBe('media-1');
		const [url, init] = fetcher.mock.calls[0];
		expect(url).toBe('/api/v1/admin/listening/media');
		expect(init?.method).toBe('POST');
		expect(init?.body).toBeInstanceOf(FormData);
		expect((init?.body as FormData).get('file')).toBeInstanceOf(File);
		const headers = new Headers(init?.headers);
		expect(headers.get('Content-Type')).toBeNull();
	});

	it('triggers bodyless renderAdminSetAudio and maps API errors with status & fieldErrors', async () => {
		const fetcher = vi
			.fn<typeof fetch>()
			.mockResolvedValueOnce(
				jsonResponse({
					success: true,
					data: { set: { id: 'set-1', version: 2, items: [] }, rendered_count: 2, skipped_count: 0 }
				})
			)
			.mockResolvedValueOnce(
				jsonResponse(
					{
						success: false,
						error: 'layanan render audio belum dikonfigurasi',
						field_errors: { title: 'Wajib diisi' }
					},
					503
				)
			);
		const source = new ListeningSource(fetcher);

		const rendered = await source.renderAdminSetAudio('set-1');
		expect(rendered.rendered_count).toBe(2);
		const [url, init] = fetcher.mock.calls[0];
		expect(url).toBe('/api/v1/admin/listening/sets/set-1/render-audio');
		expect(init?.body).toBeUndefined();

		await expect(source.renderAdminSetAudio('set-1')).rejects.toSatisfy(
			(err: unknown) =>
				err instanceof ListeningApiError &&
				err.status === 503 &&
				err.fieldErrors.title === 'Wajib diisi'
		);
	});
});
