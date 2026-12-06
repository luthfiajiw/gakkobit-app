import { describe, expect, it } from 'vitest';
import {
	buildSubmitAnswers,
	canStartOrResumeAudio,
	formatAudioTime,
	formatListeningScore,
	getListeningPlayerCapabilities,
	normalizePlaybackRate,
	shouldShowPromptAfter,
	shouldShowPromptBefore
} from './listening-player.model';

describe('listening-player.model', () => {
	it('allows replay, seeking, pause, and 0.75x/1x speed in practice mode', () => {
		const caps = getListeningPlayerCapabilities('practice', false);
		expect(caps.canReplay).toBe(true);
		expect(caps.canSeek).toBe(true);
		expect(caps.canPause).toBe(true);
		expect(caps.allowedRates).toEqual([0.75, 1]);
		expect(caps.canCheckPerItem).toBe(true);
		expect(normalizePlaybackRate('practice', 0.75)).toBe(0.75);
		expect(canStartOrResumeAudio('practice', 3, 'ended')).toBe(true);
	});

	it('enforces single-play lock with no replay, seek, pause, or speed change in simulation mode', () => {
		const caps = getListeningPlayerCapabilities('simulation', false);
		expect(caps.canReplay).toBe(false);
		expect(caps.canSeek).toBe(false);
		expect(caps.canPause).toBe(false);
		expect(caps.allowedRates).toEqual([1]);
		expect(caps.canCheckPerItem).toBe(false);
		expect(normalizePlaybackRate('simulation', 0.75)).toBe(1);

		expect(canStartOrResumeAudio('simulation', 0, 'idle')).toBe(true);
		expect(canStartOrResumeAudio('simulation', 0, 'playing')).toBe(false);
		expect(canStartOrResumeAudio('simulation', 1, 'ended')).toBe(false);
		expect(canStartOrResumeAudio('simulation', 1, 'idle')).toBe(false);
	});

	it('unlocks replay and speed controls during post-submit review even for simulation attempts', () => {
		const caps = getListeningPlayerCapabilities('simulation', true);
		expect(caps.canReplay).toBe(true);
		expect(caps.canSeek).toBe(true);
		expect(caps.allowedRates).toEqual([0.75, 1]);
		expect(caps.canCheckPerItem).toBe(false);
		expect(canStartOrResumeAudio('simulation', 1, 'ended', true)).toBe(true);
	});

	it('computes prompt placement for before, after, and both', () => {
		expect(shouldShowPromptBefore('before')).toBe(true);
		expect(shouldShowPromptAfter('before')).toBe(false);

		expect(shouldShowPromptBefore('after')).toBe(false);
		expect(shouldShowPromptAfter('after')).toBe(true);

		expect(shouldShowPromptBefore('both')).toBe(true);
		expect(shouldShowPromptAfter('both')).toBe(true);
	});

	it('builds submit answers only for answered items and formats times & scores', () => {
		const items = [
			{
				id: 'i-1',
				item_type: 'kadai' as const,
				order_index: 1,
				prompt_text: 'Q1',
				question_position: 'after' as const,
				options: []
			},
			{
				id: 'i-2',
				item_type: 'kadai' as const,
				order_index: 2,
				prompt_text: 'Q2',
				question_position: 'after' as const,
				options: []
			}
		];
		expect(buildSubmitAnswers(items, { 'i-2': 1 })).toEqual([
			{ item_id: 'i-2', selected_index: 1 }
		]);
		expect(formatAudioTime(75)).toBe('1:15');
		expect(formatAudioTime(Number.NaN)).toBe('0:00');
		expect(formatListeningScore(null)).toBe('—');
		expect(formatListeningScore(83.333)).toBe('83.3%');
		expect(formatListeningScore(100)).toBe('100%');
	});
});
