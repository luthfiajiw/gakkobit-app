import { describe, expect, it } from 'vitest';
import type {
	SrsSession,
	SrsSessionCard,
	SubmitSrsReviewResult
} from '../../domain/entities/srs.entity';
import {
	applyReviewResult,
	buildSubmitSrsReviewPayload,
	calculateSessionProgress,
	clampDurationMs,
	createReviewSessionState,
	generateReviewIdempotencyKey,
	getSrsCardIdentityKey,
	shouldDecrementDueCount
} from './srs-review-session.model';

function makeCard(id: string, isNew = false): SrsSessionCard {
	return {
		vocabulary_id: id,
		topic_id: 'topic-1',
		topic_title: 'Sekolah',
		level: 'N5',
		is_new: isNew,
		state: isNew ? 0 : 2,
		kanji: `漢字-${id}`,
		hiragana: `かんじ-${id}`,
		furigana: [{ text: `漢字-${id}`, reading: `かんじ-${id}` }],
		romaji: `kanji-${id}`,
		translation: `arti-${id}`,
		example: { japanese: '例文', indonesian: 'Contoh' },
		type: 'noun',
		due_at: '2026-11-30T10:00:00Z',
		preview_intervals: {
			again: { label: '1 mnt', seconds: 60 },
			hard: { label: '6 mnt', seconds: 360 },
			good: { label: '1 hari', seconds: 86400 },
			easy: { label: '4 hari', seconds: 345600 }
		}
	};
}

function makeResult(overrides: Partial<SubmitSrsReviewResult> = {}): SubmitSrsReviewResult {
	return {
		vocabulary_id: 'c1',
		rating: 3,
		state: 2,
		stability: 3.2,
		difficulty: 5.0,
		scheduled_days: 3,
		next_due_at: '2026-12-03T10:00:00Z',
		requeue_in_session: false,
		xp_awarded: 1,
		today_xp: 11,
		daily_xp_goal: 20,
		current_streak: 4,
		...overrides
	};
}

describe('srs-review-session.model', () => {
	it('creates initial state from session payload', () => {
		const session: SrsSession = {
			cards: [makeCard('c1'), makeCard('c2', true)],
			due_remaining: 5,
			new_remaining: 3,
			session_total: 2
		};

		const state = createReviewSessionState(session);

		expect(state.queue).toHaveLength(2);
		expect(state.initialCount).toBe(2);
		expect(state.completedUniqueIds).toEqual([]);
		expect(state.dueRemainingFromServer).toBe(5);
		expect(state.newRemainingFromServer).toBe(3);
	});

	it('advances queue and records completion when requeue_in_session is false', () => {
		const c1 = makeCard('c1');
		const c2 = makeCard('c2');
		const state = createReviewSessionState({
			cards: [c1, c2],
			due_remaining: 0,
			new_remaining: 0,
			session_total: 2
		});

		const next = applyReviewResult(state, c1, makeResult({ vocabulary_id: 'c1', xp_awarded: 2 }));

		expect(next.queue.map((c) => c.vocabulary_id)).toEqual(['c2']);
		expect(next.completedUniqueIds).toEqual(['c1']);
		expect(next.reviewedCount).toBe(1);
		expect(next.correctCount).toBe(1);
		expect(next.againCount).toBe(0);
		expect(next.xpEarned).toBe(2);
		expect(next.todayXp).toBe(11);
		expect(next.currentStreak).toBe(4);
		expect(calculateSessionProgress(next)).toEqual({ completed: 1, total: 2, percent: 50 });
	});

	it('re-queues card inside the session when requeue_in_session is true', () => {
		const cards = [
			makeCard('c1', true),
			makeCard('c2'),
			makeCard('c3'),
			makeCard('c4'),
			makeCard('c5')
		];
		const state = createReviewSessionState({
			cards,
			due_remaining: 0,
			new_remaining: 0,
			session_total: cards.length
		});

		const afterAgain = applyReviewResult(
			state,
			cards[0],
			makeResult({
				vocabulary_id: 'c1',
				rating: 1,
				state: 1,
				requeue_in_session: true,
				xp_awarded: 2
			}),
			3
		);

		expect(afterAgain.queue.map((c) => c.vocabulary_id)).toEqual(['c2', 'c3', 'c4', 'c1', 'c5']);
		expect(afterAgain.queue[3].is_new).toBe(false);
		expect(afterAgain.completedUniqueIds).toEqual([]);
		expect(afterAgain.againCount).toBe(1);
		expect(afterAgain.correctCount).toBe(0);
		expect(afterAgain.xpEarned).toBe(2);
		expect(calculateSessionProgress(afterAgain)).toEqual({ completed: 0, total: 5, percent: 0 });
	});

	it('re-queues card at end when remaining queue is shorter than offset', () => {
		const c1 = makeCard('c1');
		const c2 = makeCard('c2');
		const state = createReviewSessionState({
			cards: [c1, c2],
			due_remaining: 0,
			new_remaining: 0,
			session_total: 2
		});

		const afterAgain = applyReviewResult(
			state,
			c1,
			makeResult({ vocabulary_id: 'c1', rating: 1, requeue_in_session: true, xp_awarded: 0 }),
			3
		);

		expect(afterAgain.queue.map((c) => c.vocabulary_id)).toEqual(['c2', 'c1']);
	});

	it('clamps duration_ms to valid backend bounds [0, 600000]', () => {
		expect(clampDurationMs(-100)).toBe(0);
		expect(clampDurationMs(Number.NaN)).toBe(0);
		expect(clampDurationMs(3456.7)).toBe(3457);
		expect(clampDurationMs(999_999)).toBe(600_000);
	});

	it('generates distinct non-empty idempotency keys', () => {
		const k1 = generateReviewIdempotencyKey();
		const k2 = generateReviewIdempotencyKey();

		expect(k1.length).toBeGreaterThan(8);
		expect(k2.length).toBeGreaterThan(8);
		expect(k1).not.toBe(k2);
	});

	it('does not decrement due_count when a requeued new card later graduates in the same session', () => {
		const newCard = makeCard('new-1', true);
		const dueCard = makeCard('due-1', false);
		const initial = createReviewSessionState({
			cards: [newCard, dueCard],
			due_remaining: 0,
			new_remaining: 0,
			session_total: 2
		});

		expect(initial.initialDueIds).toEqual(['due-1']);

		// 1. New card rated Again -> requeued with is_new: false
		const againResult = makeResult({
			vocabulary_id: 'new-1',
			rating: 1,
			state: 1,
			requeue_in_session: true
		});
		expect(shouldDecrementDueCount(initial, newCard, againResult)).toBe(false);
		const afterRequeue = applyReviewResult(initial, newCard, againResult, 3);

		// 2. Due card rated Good -> should decrement due_count once
		const dueGoodResult = makeResult({
			vocabulary_id: 'due-1',
			rating: 3,
			requeue_in_session: false
		});
		expect(shouldDecrementDueCount(afterRequeue, afterRequeue.queue[0], dueGoodResult)).toBe(true);
		const afterDue = applyReviewResult(afterRequeue, afterRequeue.queue[0], dueGoodResult);

		// 3. Requeued new card (now is_new === false) graduates -> MUST NOT decrement due_count
		const requeuedCard = afterDue.queue[0];
		expect(requeuedCard.vocabulary_id).toBe('new-1');
		expect(requeuedCard.is_new).toBe(false);
		const newGraduatedResult = makeResult({
			vocabulary_id: 'new-1',
			rating: 3,
			requeue_in_session: false
		});
		expect(shouldDecrementDueCount(afterDue, requeuedCard, newGraduatedResult)).toBe(false);
	});

	it('decrements due_count once when a requeued due card later graduates', () => {
		const dueCard = makeCard('due-1', false);
		const initial = createReviewSessionState({
			cards: [dueCard],
			due_remaining: 0,
			new_remaining: 0,
			session_total: 1
		});

		const againResult = makeResult({
			vocabulary_id: 'due-1',
			rating: 1,
			requeue_in_session: true
		});
		expect(shouldDecrementDueCount(initial, dueCard, againResult)).toBe(false);
		const afterRequeue = applyReviewResult(initial, dueCard, againResult);

		const goodResult = makeResult({
			vocabulary_id: 'due-1',
			rating: 3,
			requeue_in_session: false
		});
		expect(shouldDecrementDueCount(afterRequeue, afterRequeue.queue[0], goodResult)).toBe(true);
	});

	it('builds backward-compatible review payload for vocabulary and omits vocabulary_id for kanji/grammar', () => {
		const vocabCard = makeCard('v-1');
		expect(buildSubmitSrsReviewPayload(vocabCard, 3, 2500, 'idem-1')).toEqual({
			item_type: 'vocabulary',
			item_id: 'v-1',
			vocabulary_id: 'v-1',
			rating: 3,
			duration_ms: 2500,
			idempotency_key: 'idem-1'
		});

		const kanjiCard: SrsSessionCard = {
			...makeCard('00000000-0000-0000-0000-000000000000'),
			item_type: 'kanji',
			item_id: 'k-1'
		};
		expect(buildSubmitSrsReviewPayload(kanjiCard, 4, 1200, 'idem-2')).toEqual({
			item_type: 'kanji',
			item_id: 'k-1',
			rating: 4,
			duration_ms: 1200,
			idempotency_key: 'idem-2'
		});

		const grammarCard: SrsSessionCard = {
			...makeCard('00000000-0000-0000-0000-000000000000'),
			item_type: 'grammar',
			item_id: 'g-1'
		};
		expect(buildSubmitSrsReviewPayload(grammarCard, 2, 3100, 'idem-3')).toEqual({
			item_type: 'grammar',
			item_id: 'g-1',
			rating: 2,
			duration_ms: 3100,
			idempotency_key: 'idem-3'
		});
	});

	it('tracks polymorphic cards with distinct identity keys even if UUIDs match across types', () => {
		const vocabCard: SrsSessionCard = {
			...makeCard('same-id', false),
			item_type: 'vocabulary',
			item_id: 'same-id'
		};
		const kanjiCard: SrsSessionCard = {
			...makeCard('same-id', false),
			item_type: 'kanji',
			item_id: 'same-id'
		};

		expect(getSrsCardIdentityKey(vocabCard)).toBe('same-id');
		expect(getSrsCardIdentityKey(kanjiCard)).toBe('kanji:same-id');

		const state = createReviewSessionState({
			cards: [vocabCard, kanjiCard],
			due_remaining: 0,
			new_remaining: 0,
			session_total: 2
		});
		const afterVocab = applyReviewResult(state, vocabCard, makeResult({ vocabulary_id: 'same-id' }));
		expect(afterVocab.completedUniqueIds).toEqual(['same-id']);
		expect(
			shouldDecrementDueCount(afterVocab, kanjiCard, makeResult({ item_type: 'kanji', item_id: 'same-id' }))
		).toBe(true);
	});
});
