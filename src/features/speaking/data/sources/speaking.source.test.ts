import { describe, expect, it, vi } from 'vitest';
import {
	grammarExampleItemKey,
	kotobaExampleItemKey,
	kotobaWordItemKey,
	listeningTurnItemKey,
	readingSentenceItemKey,
	SpeakingApiError
} from '../../domain/entities/speaking.entity';
import { SpeakingSource } from './speaking.source';

function jsonResponse(body: unknown, status = 200): Response {
	return new Response(JSON.stringify(body), {
		status,
		headers: { 'Content-Type': 'application/json' }
	});
}

describe('SpeakingSource & item_key helpers', () => {
	it('builds deterministic cross-module item_key formats', () => {
		expect(kotobaWordItemKey('v-1')).toBe('word:v-1');
		expect(kotobaExampleItemKey('v-1')).toBe('example:v-1');
		expect(grammarExampleItemKey('ex-1')).toBe('example:ex-1');
		expect(readingSentenceItemKey('r-1', 2, 1)).toBe('sentence:r-1:2:1');
		expect(listeningTurnItemKey('item-1', 0)).toBe('turn:item-1:0');
	});

	it('fetches quota, assessment token (including 429), and shadowing deck', async () => {
		const fetcher = vi
			.fn<typeof fetch>()
			.mockResolvedValueOnce(
				jsonResponse({
					success: true,
					data: {
						daily_limit: 50,
						used_today: 4,
						remaining: 46,
						max_duration_seconds: 15,
						local_day: '2026-12-05'
					}
				})
			)
			.mockResolvedValueOnce(
				jsonResponse(
					{
						success: false,
						error: 'kuota latihan pelafalan harian telah habis'
					},
					429
				)
			)
			.mockResolvedValueOnce(
				jsonResponse({
					success: true,
					data: [
						{
							source_type: 'listening',
							item_key: 'turn:item-1:0',
							level: 'N5',
							japanese: '切符を買います。',
							translation_id: '',
							context_title: 'Set 1',
							audio_url: 'https://cdn.example/a.mp3',
							best_overall_score: 88,
							attempts_count: 1
						}
					],
					meta: { page: 1, limit: 12, total: 1, total_pages: 1 }
				})
			);

		const source = new SpeakingSource(fetcher);

		const quota = await source.getQuota();
		expect(quota.remaining).toBe(46);

		await expect(source.issueAssessmentToken()).rejects.toSatisfy(
			(err: unknown) => err instanceof SpeakingApiError && err.status === 429
		);

		const deck = await source.listShadowing({ level: 'N5', source: 'listening', page: 1, limit: 12 });
		expect(deck.items[0]?.item_key).toBe('turn:item-1:0');
		expect(fetcher).toHaveBeenNthCalledWith(
			3,
			'/api/v1/speaking/shadowing?level=N5&source=listening&page=1&limit=12',
			expect.any(Object)
		);
	});

	it('submits speaking scores to POST /api/v1/speaking/results without audio data', async () => {
		const fetcher = vi.fn<typeof fetch>().mockResolvedValue(
			jsonResponse({
				success: true,
				data: {
					source_type: 'grammar',
					item_key: 'example:ex-1',
					overall_score: 90,
					best_overall_score: 90,
					best_accuracy_score: 92,
					best_fluency_score: 88,
					best_completeness_score: 95,
					is_new_best: true,
					attempts_count: 1,
					quota: {
						daily_limit: 50,
						used_today: 1,
						remaining: 49,
						max_duration_seconds: 15,
						local_day: '2026-12-05'
					},
					xp_awarded: 2,
					today_xp: 10,
					daily_xp_goal: 20,
					current_streak: 2
				}
			})
		);
		const source = new SpeakingSource(fetcher);

		const payload = {
			source_type: 'grammar' as const,
			item_key: 'example:ex-1',
			level: 'N5',
			reference_text: '学校へ行きます',
			duration_ms: 2100,
			overall_score: 90,
			accuracy_score: 92,
			fluency_score: 88,
			completeness_score: 95
		};

		const res = await source.recordResult(payload);
		expect(res.xp_awarded).toBe(2);
		expect(res.is_new_best).toBe(true);
		expect(fetcher).toHaveBeenCalledWith(
			'/api/v1/speaking/results',
			expect.objectContaining({
				method: 'POST',
				body: JSON.stringify(payload)
			})
		);
	});
});
