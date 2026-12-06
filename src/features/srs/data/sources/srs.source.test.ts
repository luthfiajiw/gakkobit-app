import { describe, expect, it, vi } from 'vitest';
import { HttpError } from '$lib/http/http-error';
import { SrsSource } from './srs.source';

function sourceWith(response: Response) {
	const fetch = vi.fn<typeof globalThis.fetch>().mockResolvedValue(response);
	return { source: new SrsSource(fetch), fetch };
}

describe('SrsSource', () => {
	it('fetches SRS summary from GET /api/v1/srs/summary', async () => {
		const mockSummary = {
			due_count: 12,
			new_available_count: 25,
			new_introduced_today: 4,
			daily_new_limit: 10,
			enrolled_topics_count: 3,
			total_cards: 90
		};
		const { source, fetch } = sourceWith(Response.json({ success: true, data: mockSummary }));

		const result = await source.getSummary();

		expect(result).toEqual(mockSummary);
		expect(fetch).toHaveBeenCalledWith('/api/v1/srs/summary', expect.any(Object));
	});

	it('fetches SRS review session from GET /api/v1/srs/session', async () => {
		const mockSession = {
			cards: [
				{
					vocabulary_id: 'v-1',
					topic_id: 't-1',
					topic_title: 'Sekolah',
					level: 'N5',
					is_new: true,
					state: 0,
					kanji: '学校',
					hiragana: 'がっこう',
					furigana: [{ text: '学校', reading: 'がっこう' }],
					romaji: 'gakkou',
					translation: 'sekolah',
					example: { japanese: '学校へ行きます。', indonesian: 'Pergi ke sekolah.' },
					type: 'noun',
					due_at: '2026-11-30T10:00:00Z',
					preview_intervals: {
						again: { label: '1 mnt', seconds: 60 },
						hard: { label: '6 mnt', seconds: 360 },
						good: { label: '10 mnt', seconds: 600 },
						easy: { label: '4 hari', seconds: 345600 }
					}
				}
			],
			due_remaining: 0,
			new_remaining: 9,
			session_total: 1
		};
		const { source, fetch } = sourceWith(Response.json({ success: true, data: mockSession }));

		const result = await source.getSession();

		expect(result).toEqual(mockSession);
		expect(fetch).toHaveBeenCalledWith('/api/v1/srs/session', expect.any(Object));
	});

	it('submits review via POST /api/v1/srs/reviews', async () => {
		const payload = {
			vocabulary_id: 'v-1',
			rating: 3 as const,
			duration_ms: 4200,
			idempotency_key: 'key-123'
		};
		const mockResult = {
			vocabulary_id: 'v-1',
			rating: 3 as const,
			state: 2,
			stability: 4.5,
			difficulty: 5.1,
			scheduled_days: 4,
			next_due_at: '2026-12-04T10:00:00Z',
			requeue_in_session: false,
			xp_awarded: 2,
			today_xp: 12,
			daily_xp_goal: 20,
			current_streak: 5
		};
		const { source, fetch } = sourceWith(Response.json({ success: true, data: mockResult }));

		const result = await source.submitReview(payload);

		expect(result).toEqual(mockResult);
		expect(fetch).toHaveBeenCalledWith(
			'/api/v1/srs/reviews',
			expect.objectContaining({
				method: 'POST',
				body: JSON.stringify(payload)
			})
		);
	});

	it('fetches topic status with encoded topic ID', async () => {
		const mockStatus = {
			topic_id: 'topic/1',
			enrolled: true,
			enrolled_at: '2026-11-30T08:00:00Z',
			total_cards: 20,
			new_cards: 10,
			learning_cards: 3,
			review_cards: 5,
			mastered_cards: 2,
			due_cards: 4
		};
		const { source, fetch } = sourceWith(Response.json({ success: true, data: mockStatus }));

		const result = await source.getTopicStatus('topic/1');

		expect(result).toEqual(mockStatus);
		expect(fetch).toHaveBeenCalledWith('/api/v1/srs/topics/topic%2F1/status', expect.any(Object));
	});

	it('enrolls generic SRS source via POST /api/v1/srs/enrollments', async () => {
		const payload = {
			source_type: 'kotoba_topic' as const,
			source_id: 'topic-1'
		};
		const mockStatus = {
			source_type: 'kotoba_topic' as const,
			source_id: 'topic-1',
			enrolled: true,
			enrolled_at: '2026-11-30T08:00:00Z',
			total_cards: 15,
			new_cards: 15,
			learning_cards: 0,
			review_cards: 0,
			mastered_cards: 0,
			due_cards: 0
		};
		const { source, fetch } = sourceWith(Response.json({ success: true, data: mockStatus }));

		const result = await source.enroll(payload);

		expect(result).toEqual(mockStatus);
		expect(fetch).toHaveBeenCalledWith(
			'/api/v1/srs/enrollments',
			expect.objectContaining({
				method: 'POST',
				body: JSON.stringify(payload)
			})
		);
	});

	it('submits polymorphic review with item_type and item_id via POST /api/v1/srs/reviews', async () => {
		const payload = {
			item_type: 'kanji' as const,
			item_id: 'k-1',
			rating: 4 as const,
			duration_ms: 1800,
			idempotency_key: 'key-kanji-1'
		};
		const mockResult = {
			item_type: 'kanji' as const,
			item_id: 'k-1',
			vocabulary_id: '00000000-0000-0000-0000-000000000000',
			rating: 4 as const,
			state: 2,
			stability: 5.0,
			difficulty: 4.2,
			scheduled_days: 5,
			next_due_at: '2026-12-05T10:00:00Z',
			requeue_in_session: false,
			xp_awarded: 2,
			today_xp: 4,
			daily_xp_goal: 20,
			current_streak: 2
		};
		const { source, fetch } = sourceWith(Response.json({ success: true, data: mockResult }));

		const result = await source.submitReview(payload);

		expect(result).toEqual(mockResult);
		expect(fetch).toHaveBeenCalledWith(
			'/api/v1/srs/reviews',
			expect.objectContaining({
				method: 'POST',
				body: JSON.stringify(payload)
			})
		);
	});

	it('enrolls topic via POST /api/v1/srs/topics/:id/enroll', async () => {
		const mockStatus = {
			topic_id: 'topic-1',
			enrolled: true,
			enrolled_at: '2026-11-30T08:00:00Z',
			total_cards: 15,
			new_cards: 15,
			learning_cards: 0,
			review_cards: 0,
			mastered_cards: 0,
			due_cards: 0
		};
		const { source, fetch } = sourceWith(Response.json({ success: true, data: mockStatus }));

		const result = await source.enrollTopic('topic-1');

		expect(result).toEqual(mockStatus);
		expect(fetch).toHaveBeenCalledWith(
			'/api/v1/srs/topics/topic-1/enroll',
			expect.objectContaining({ method: 'POST' })
		);
	});

	it('resets topic via DELETE /api/v1/srs/topics/:id', async () => {
		const { source, fetch } = sourceWith(
			Response.json({ success: true, message: 'Progres topik direset.' })
		);

		await source.resetTopic('topic-1');

		expect(fetch).toHaveBeenCalledWith(
			'/api/v1/srs/topics/topic-1',
			expect.objectContaining({ method: 'DELETE' })
		);
	});

	it('throws HttpError when API returns an error status', async () => {
		const { source } = sourceWith(
			Response.json({ success: false, error: 'Akses level diperlukan.' }, { status: 403 })
		);

		await expect(source.enrollTopic('paid-topic')).rejects.toThrow(HttpError);
	});

	it('fetches JLPT mastery and 30d accuracy stats from GET /api/v1/srs/stats', async () => {
		const mockStats = {
			mastery_by_level: [
				{
					level_code: 'N5',
					total_vocab: 120,
					enrolled_vocab: 60,
					learning_vocab: 25,
					mastered_vocab: 15
				},
				{
					level_code: 'N4',
					total_vocab: 80,
					enrolled_vocab: 0,
					learning_vocab: 0,
					mastered_vocab: 0
				},
				{
					level_code: 'N3',
					total_vocab: 0,
					enrolled_vocab: 0,
					learning_vocab: 0,
					mastered_vocab: 0
				},
				{
					level_code: 'N2',
					total_vocab: 0,
					enrolled_vocab: 0,
					learning_vocab: 0,
					mastered_vocab: 0
				},
				{
					level_code: 'N1',
					total_vocab: 0,
					enrolled_vocab: 0,
					learning_vocab: 0,
					mastered_vocab: 0
				}
			],
			accuracy_30d: {
				total_reviews: 40,
				correct_reviews: 35,
				accuracy_percent: 87.5
			}
		};
		const { source, fetch } = sourceWith(Response.json({ success: true, data: mockStats }));

		const result = await source.getStats();

		expect(result).toEqual(mockStats);
		expect(fetch).toHaveBeenCalledWith('/api/v1/srs/stats', expect.any(Object));
	});
});
