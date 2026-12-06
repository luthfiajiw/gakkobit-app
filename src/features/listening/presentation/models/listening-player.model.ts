import type {
	AnswerListeningItemPayload,
	ListeningAttemptMode,
	ListeningFurigana,
	ListeningQuestionPosition,
	ListeningScriptTurn,
	StudentListeningAttemptItem
} from '../../domain/entities/listening.entity';

export const LISTENING_PLAYBACK_RATES = [0.75, 1] as const;
export type ListeningPlaybackRate = (typeof LISTENING_PLAYBACK_RATES)[number];

export type AudioPlaybackStatus = 'idle' | 'playing' | 'paused' | 'ended';

export interface ListeningPlayerCapabilities {
	canReplay: boolean;
	canSeek: boolean;
	canPause: boolean;
	allowedRates: readonly ListeningPlaybackRate[];
	canCheckPerItem: boolean;
}

export function getListeningPlayerCapabilities(
	mode: ListeningAttemptMode,
	isReview = false
): ListeningPlayerCapabilities {
	if (isReview || mode === 'practice') {
		return {
			canReplay: true,
			canSeek: true,
			canPause: true,
			allowedRates: LISTENING_PLAYBACK_RATES,
			canCheckPerItem: !isReview
		};
	}
	return {
		canReplay: false,
		canSeek: false,
		canPause: false,
		allowedRates: [1],
		canCheckPerItem: false
	};
}

export function canStartOrResumeAudio(
	mode: ListeningAttemptMode,
	playCount: number,
	status: AudioPlaybackStatus,
	isReview = false
): boolean {
	if (isReview || mode === 'practice') {
		return true;
	}
	// Simulation mode: allow starting only once while completely unplayed.
	return playCount === 0 && status === 'idle';
}

export function normalizePlaybackRate(
	mode: ListeningAttemptMode,
	requestedRate: ListeningPlaybackRate,
	isReview = false
): ListeningPlaybackRate {
	const caps = getListeningPlayerCapabilities(mode, isReview);
	return caps.allowedRates.includes(requestedRate) ? requestedRate : 1;
}

export function shouldShowPromptBefore(position: ListeningQuestionPosition): boolean {
	return position === 'before' || position === 'both';
}

export function shouldShowPromptAfter(position: ListeningQuestionPosition): boolean {
	return position === 'after' || position === 'both';
}

export function buildSubmitAnswers(
	items: readonly StudentListeningAttemptItem[],
	selections: Readonly<Record<string, number>>
): AnswerListeningItemPayload[] {
	const answers: AnswerListeningItemPayload[] = [];
	for (const item of items) {
		const selected = selections[item.id];
		if (typeof selected === 'number' && Number.isInteger(selected) && selected >= 0) {
			answers.push({ item_id: item.id, selected_index: selected });
		}
	}
	return answers;
}

export function countAnsweredItems(
	items: readonly StudentListeningAttemptItem[],
	selections: Readonly<Record<string, number>>
): number {
	return buildSubmitAnswers(items, selections).length;
}

export function formatAudioTime(seconds: number): string {
	if (!Number.isFinite(seconds) || seconds < 0) return '0:00';
	const total = Math.floor(seconds);
	const mins = Math.floor(total / 60);
	const secs = total % 60;
	return `${mins}:${secs.toString().padStart(2, '0')}`;
}

export function formatListeningScore(score: number | null | undefined): string {
	if (score === null || score === undefined || !Number.isFinite(score)) return '—';
	const rounded = Math.round(score * 10) / 10;
	return Number.isInteger(rounded) ? `${rounded}%` : `${rounded.toFixed(1)}%`;
}

export function getTurnDisplaySegments(turn: ListeningScriptTurn): ListeningFurigana[] {
	if (Array.isArray(turn.furigana) && turn.furigana.length > 0) {
		return turn.furigana;
	}
	return [{ text: turn.text }];
}

export function optionLetterLabel(index: number): string {
	return String(index + 1);
}
