import type {
	SrsRating,
	SrsSession,
	SrsSessionCard,
	SubmitSrsReviewPayload,
	SubmitSrsReviewResult
} from '../../domain/entities/srs.entity';
import { resolveSrsCardItemType } from './srs-card-dispatcher.model';

export const DEFAULT_REQUEUE_OFFSET = 3;
export const MAX_REVIEW_DURATION_MS = 600_000;

export interface SrsReviewSessionState {
	queue: SrsSessionCard[];
	initialCount: number;
	initialDueIds: string[];
	completedUniqueIds: string[];
	reviewedCount: number;
	correctCount: number;
	againCount: number;
	xpEarned: number;
	todayXp: number | null;
	dailyXpGoal: number | null;
	currentStreak: number | null;
	dueRemainingFromServer: number;
	newRemainingFromServer: number;
}

export function getSrsCardItemId(
	card: Pick<SrsSessionCard, 'item_id' | 'vocabulary_id'>
): string {
	return card.item_id?.trim() || card.vocabulary_id;
}

export function getSrsCardIdentityKey(
	card: Pick<SrsSessionCard, 'item_type' | 'item_id' | 'vocabulary_id'>
): string {
	const itemType = resolveSrsCardItemType(card);
	const itemId = getSrsCardItemId(card);
	return itemType === 'vocabulary' ? itemId : `${itemType}:${itemId}`;
}

export function buildSubmitSrsReviewPayload(
	card: Pick<SrsSessionCard, 'item_type' | 'item_id' | 'vocabulary_id'>,
	rating: SrsRating,
	durationMs: number,
	idempotencyKey: string
): SubmitSrsReviewPayload {
	const itemType = resolveSrsCardItemType(card);
	const itemId = getSrsCardItemId(card);

	if (itemType === 'vocabulary') {
		return {
			item_type: 'vocabulary',
			item_id: itemId,
			vocabulary_id: itemId,
			rating,
			duration_ms: durationMs,
			idempotency_key: idempotencyKey
		};
	}

	return {
		item_type: itemType,
		item_id: itemId,
		rating,
		duration_ms: durationMs,
		idempotency_key: idempotencyKey
	};
}

export function createReviewSessionState(session: SrsSession): SrsReviewSessionState {
	const cards = session.cards ?? [];
	return {
		queue: [...cards],
		initialCount: cards.length,
		initialDueIds: cards.filter((card) => !card.is_new).map((card) => getSrsCardIdentityKey(card)),
		completedUniqueIds: [],
		reviewedCount: 0,
		correctCount: 0,
		againCount: 0,
		xpEarned: 0,
		todayXp: null,
		dailyXpGoal: null,
		currentStreak: null,
		dueRemainingFromServer: session.due_remaining ?? 0,
		newRemainingFromServer: session.new_remaining ?? 0
	};
}

export function shouldDecrementDueCount(
	state: SrsReviewSessionState,
	card: SrsSessionCard,
	result: SubmitSrsReviewResult
): boolean {
	if (result.requeue_in_session) return false;
	const key = getSrsCardIdentityKey(card);
	return state.initialDueIds.includes(key) && !state.completedUniqueIds.includes(key);
}

export function applyReviewResult(
	state: SrsReviewSessionState,
	card: SrsSessionCard,
	result: SubmitSrsReviewResult,
	requeueOffset = DEFAULT_REQUEUE_OFFSET
): SrsReviewSessionState {
	const [, ...restQueue] = state.queue;
	const nextQueue = [...restQueue];
	const key = getSrsCardIdentityKey(card);

	let completedUniqueIds = state.completedUniqueIds;
	if (result.requeue_in_session) {
		const requeuedCard: SrsSessionCard = {
			...card,
			is_new: false,
			state: result.state,
			due_at: result.next_due_at
		};
		const insertIndex = Math.min(Math.max(1, requeueOffset), nextQueue.length);
		nextQueue.splice(insertIndex, 0, requeuedCard);
	} else if (!completedUniqueIds.includes(key)) {
		completedUniqueIds = [...completedUniqueIds, key];
	}

	return {
		...state,
		queue: nextQueue,
		completedUniqueIds,
		reviewedCount: state.reviewedCount + 1,
		correctCount: state.correctCount + (result.rating > 1 ? 1 : 0),
		againCount: state.againCount + (result.rating === 1 ? 1 : 0),
		xpEarned: state.xpEarned + Math.max(0, result.xp_awarded),
		todayXp: result.today_xp,
		dailyXpGoal: result.daily_xp_goal,
		currentStreak: result.current_streak
	};
}

export function calculateSessionProgress(state: SrsReviewSessionState): {
	completed: number;
	total: number;
	percent: number;
} {
	const total = state.initialCount;
	const completed = Math.min(total, state.completedUniqueIds.length);
	const percent = total > 0 ? Math.round((completed / total) * 100) : 100;
	return { completed, total, percent };
}

export function clampDurationMs(ms: number): number {
	if (!Number.isFinite(ms) || ms < 0) return 0;
	return Math.min(MAX_REVIEW_DURATION_MS, Math.round(ms));
}

export function generateReviewIdempotencyKey(): string {
	if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
		return crypto.randomUUID();
	}
	return `rev-${Date.now()}-${Math.random().toString(36).slice(2, 12)}`;
}
