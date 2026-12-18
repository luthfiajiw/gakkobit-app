import { afterEach, describe, expect, it, vi } from 'vitest';
import { flushSync, mount, unmount } from 'svelte';
import {
	PronunciationAssessorError,
	type BrowserPronunciationAssessor
} from '$lib/speaking/pronunciation-assessor';
import type { SpeakingRepository } from '../../domain/repositories/speaking.repository';
import PronunciationPracticePanel from './pronunciation-practice-panel.svelte';
import '../../../../routes/layout.css';

let mounted: ReturnType<typeof mount> | null = null;
let target: HTMLDivElement | null = null;

afterEach(() => {
	if (mounted) {
		unmount(mounted);
		mounted = null;
	}
	target?.remove();
	target = null;
});

async function waitTick() {
	await Promise.resolve();
	flushSync();
}

describe('PronunciationPracticePanel', () => {
	it('records with mocked assessor, submits scores, shows per-word chips & local playback', async () => {
		const recordResult = vi.fn().mockResolvedValue({
			source_type: 'kotoba',
			item_key: 'word:vocab-1',
			overall_score: 91,
			best_overall_score: 91,
			best_accuracy_score: 93,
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
			today_xp: 2,
			daily_xp_goal: 20,
			current_streak: 1
		});

		const repo: SpeakingRepository = {
			getQuota: vi.fn(),
			issueAssessmentToken: vi.fn(),
			recordResult,
			listShadowing: vi.fn()
		};

		const assessor = {
			revokeUrl: vi.fn(),
			destroy: vi.fn(),
			startSession: vi.fn().mockResolvedValue({
				maxDurationSeconds: 15,
				cancel: vi.fn(),
				stopAndEvaluate: vi.fn().mockResolvedValue({
					referenceText: 'おはようございます',
					durationMs: 2800,
					overallScore: 91,
					accuracyScore: 93,
					fluencyScore: 88,
					completenessScore: 95,
					words: [
						{ word: 'おはよう', accuracyScore: 95, errorType: 'None' },
						{ word: 'ございます', accuracyScore: 84, errorType: 'None' }
					],
					recordingUrl: 'blob:mock-user-recording',
					quotaAfterToken: {
						daily_limit: 50,
						used_today: 1,
						remaining: 49,
						max_duration_seconds: 15,
						local_day: '2026-12-05'
					}
				})
			})
		} as unknown as BrowserPronunciationAssessor;

		const onResultRecorded = vi.fn();

		target = document.createElement('div');
		document.body.appendChild(target);
		mounted = mount(PronunciationPracticePanel, {
			target,
			props: {
				sourceType: 'kotoba',
				itemKey: 'word:vocab-1',
				level: 'N5',
				referenceText: 'おはようございます',
				translationId: 'selamat pagi',
				repository: repo,
				assessor,
				onResultRecorded
			}
		});
		flushSync();

		target.querySelector<HTMLButtonElement>('[data-start-record-button]')?.click();
		await waitTick();

		const stopBtn = target.querySelector<HTMLButtonElement>('[data-stop-record-button]');
		expect(stopBtn).not.toBeNull();
		stopBtn?.click();
		await waitTick();

		expect(recordResult).toHaveBeenCalledWith({
			result_id: expect.any(String),
			source_type: 'kotoba',
			item_key: 'word:vocab-1',
			level: 'N5',
			reference_text: 'おはようございます',
			duration_ms: 2800,
			overall_score: 91,
			accuracy_score: 93,
			fluency_score: 88,
			completeness_score: 95
		});
		expect(onResultRecorded).toHaveBeenCalled();
		expect(target.querySelector('[data-pronunciation-result]')?.textContent).toContain('Skor 91/100');
		expect(target.querySelector('[data-pronunciation-words]')?.textContent).toContain('おはよう');
		const userAudio = target.querySelector<HTMLAudioElement>('[data-user-recording-audio]');
		expect(userAudio?.getAttribute('src')).toBe('blob:mock-user-recording');
	});

	it('renders friendly error alert when quota is exhausted (429)', async () => {
		const assessor = {
			revokeUrl: vi.fn(),
			destroy: vi.fn(),
			startSession: vi
				.fn()
				.mockRejectedValue(
					new PronunciationAssessorError('Kuota latihan pelafalan harian habis.', 'QUOTA_EXHAUSTED')
				)
		} as unknown as BrowserPronunciationAssessor;

		target = document.createElement('div');
		document.body.appendChild(target);
		mounted = mount(PronunciationPracticePanel, {
			target,
			props: {
				sourceType: 'kotoba',
				itemKey: 'word:vocab-1',
				referenceText: '本',
				assessor
			}
		});
		flushSync();

		target.querySelector<HTMLButtonElement>('[data-start-record-button]')?.click();
		await waitTick();

		expect(target.querySelector('[role="alert"]')?.textContent).toContain(
			'Kuota latihan pelafalan harian habis.'
		);
	});
});
