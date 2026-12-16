import { describe, expect, it, vi } from 'vitest';
import { JlptApiError } from '../../domain/entities/jlpt.entity';
import { JlptSource } from './jlpt.source';

function mockJsonResponse(body: unknown, status = 200): Response {
	return new Response(JSON.stringify(body), {
		status,
		headers: { 'Content-Type': 'application/json' }
	});
}

describe('JlptSource', () => {
	it('passes unassigned_mock=true when querying admin questions for package builder', async () => {
		const fetcher = vi.fn<typeof fetch>().mockResolvedValue(
			mockJsonResponse({
				success: true,
				data: [],
				meta: { page: 1, limit: 20, total: 0, total_pages: 1 }
			})
		);
		const source = new JlptSource(fetcher);
		await source.listQuestions({ level: 'N5', usage: 'mock', unassigned_mock: true });

		expect(fetcher).toHaveBeenCalledTimes(1);
		const [url] = fetcher.mock.calls[0];
		expect(String(url)).toContain('/api/v1/admin/jlpt/questions?');
		expect(String(url)).toContain('level=N5');
		expect(String(url)).toContain('usage=mock');
		expect(String(url)).toContain('unassigned_mock=true');
	});

	it('preserves API error code and field_errors on failure', async () => {
		const fetcher = vi.fn<typeof fetch>().mockResolvedValue(
			mockJsonResponse(
				{
					success: false,
					error: 'Sesi sudah terkunci.',
					code: 'session_locked',
					field_errors: { session: 'locked' }
				},
				409
			)
		);
		const source = new JlptSource(fetcher);

		await expect(source.startSession('att-1', 'sa-1')).rejects.toSatisfy((err: unknown) => {
			return (
				err instanceof JlptApiError &&
				err.status === 409 &&
				err.code === 'session_locked' &&
				err.fieldErrors.session === 'locked'
			);
		});
	});

	it('unwraps levels array from /api/v1/jlpt/blueprints response', async () => {
		const fetcher = vi.fn<typeof fetch>().mockResolvedValue(
			mockJsonResponse({
				success: true,
				data: {
					levels: [
						{
							level: 'N5',
							max_total_score: 180,
							total_pass_mark: 80,
							timed_sessions: [],
							scored_sections: []
						}
					],
					mondai_types: []
				}
			})
		);
		const source = new JlptSource(fetcher);
		const blueprints = await source.listBlueprints();
		expect(blueprints).toHaveLength(1);
		expect(blueprints[0].level).toBe('N5');
		expect(blueprints[0].max_total_score).toBe(180);
	});

	it('sends strict JSON bodies for Dokkai check, Bunpou star check, and mistake review', async () => {
		const fetcher = vi
			.fn<typeof fetch>()
			.mockResolvedValue(mockJsonResponse({ success: true, data: { is_correct: true } }));
		const source = new JlptSource(fetcher);

		await source.checkReadingAnswers('r-1', [{ question_id: 'q-1', selected_index: 2 }]);
		const [readUrl, readInit] = fetcher.mock.calls[0];
		expect(String(readUrl)).toBe('/api/v1/readings/r-1/check');
		expect(JSON.parse(String(readInit?.body))).toEqual({
			answers: [{ question_id: 'q-1', selected_index: 2 }]
		});

		await source.checkGrammarStar('gp-1', 'ex-1', ['a', 'b', 'c', 'd']);
		const [starUrl, starInit] = fetcher.mock.calls[1];
		expect(String(starUrl)).toBe('/api/v1/grammar/points/gp-1/star-check');
		expect(JSON.parse(String(starInit?.body))).toEqual({
			example_id: 'ex-1',
			placed_tokens: ['a', 'b', 'c', 'd']
		});

		await source.submitMistakeReviewAnswer('m-1', { selected_index: 1 });
		const [revUrl, revInit] = fetcher.mock.calls[2];
		expect(String(revUrl)).toBe('/api/v1/jlpt/mistakes/m-1/review');
		expect(JSON.parse(String(revInit?.body))).toEqual({ selected_index: 1 });
	});

	it('calls placement endpoints with strict JSON payloads', async () => {
		const fetcher = vi
			.fn<typeof fetch>()
			.mockResolvedValue(
				mockJsonResponse({ success: true, data: { attempt_id: 'p-1', status: 'in_progress' } })
			);
		const source = new JlptSource(fetcher);

		await source.startOrResumePlacementAttempt();
		expect(String(fetcher.mock.calls[0][0])).toBe('/api/v1/jlpt/placement/attempts');
		expect(fetcher.mock.calls[0][1]?.method).toBe('POST');

		await source.submitPlacementStage('p-1', 'kana', [{ question_id: 'q-1', selected_index: 0 }]);
		expect(String(fetcher.mock.calls[1][0])).toBe(
			'/api/v1/jlpt/placement/attempts/p-1/stages/kana/submit'
		);
		expect(JSON.parse(String(fetcher.mock.calls[1][1]?.body))).toEqual({
			answers: [{ question_id: 'q-1', selected_index: 0 }]
		});

		await source.dismissPlacementOnboarding();
		expect(String(fetcher.mock.calls[2][0])).toBe('/api/v1/jlpt/placement/dismiss-onboarding');

		await source.abandonPlacementAttempt('p-1');
		expect(String(fetcher.mock.calls[3][0])).toBe('/api/v1/jlpt/placement/attempts/p-1/abandon');
	});
});
