import {
	evaluateStroke,
	type StrokeGuideData,
	type StrokePoint
} from '$lib/stroke/stroke-evaluator';

export type KanjiWritingOutcome = 'idle' | 'correct' | 'incorrect' | 'completed';

export interface KanjiWritingPracticeResult {
	character: string;
	totalStrokes: number;
	correctStrokes: number;
	mistakes: number;
	totalAttempts: number;
	accuracyPercent: number;
	usedGuide: boolean;
}

export interface KanjiWritingPracticeState {
	completedStrokes: StrokePoint[][];
	totalAttempts: number;
	mistakes: number;
	lastOutcome: KanjiWritingOutcome;
	lastMessage: string;
	usedGuide: boolean;
}

export function calculateWritingAccuracyPercent(
	correctStrokes: number,
	totalAttempts: number
): number {
	if (totalAttempts <= 0) return 100;
	return Math.max(0, Math.min(100, Math.round((correctStrokes / totalAttempts) * 100)));
}

export function createWritingPracticeState(showGuide: boolean): KanjiWritingPracticeState {
	return {
		completedStrokes: [],
		totalAttempts: 0,
		mistakes: 0,
		lastOutcome: 'idle',
		lastMessage: '',
		usedGuide: showGuide
	};
}

export function markGuideVisible(
	state: KanjiWritingPracticeState,
	showGuide: boolean
): KanjiWritingPracticeState {
	if (!showGuide || state.usedGuide) return state;
	return {
		...state,
		usedGuide: true
	};
}

export function applyWritingPracticeStroke(
	state: KanjiWritingPracticeState,
	guide: StrokeGuideData,
	points: StrokePoint[],
	character: string
): {
	state: KanjiWritingPracticeState;
	accepted: boolean;
	completedResult: KanjiWritingPracticeResult | null;
} {
	const totalStrokes = guide.strokes.length;
	const expectedIndex = state.completedStrokes.length;
	if (totalStrokes === 0 || expectedIndex >= totalStrokes) {
		return { state, accepted: false, completedResult: null };
	}

	const nextAttempts = state.totalAttempts + 1;
	const isValid = evaluateStroke(guide, expectedIndex, points);

	if (!isValid) {
		return {
			accepted: false,
			completedResult: null,
			state: {
				...state,
				totalAttempts: nextAttempts,
				mistakes: state.mistakes + 1,
				lastOutcome: 'incorrect',
				lastMessage: `Goresan ${expectedIndex + 1} belum sesuai urutan atau arah. Coba ulangi goresan ini.`
			}
		};
	}

	const nextCompletedStrokes = [...state.completedStrokes, points];
	const isFinished = nextCompletedStrokes.length === totalStrokes;

	if (isFinished) {
		const completedResult: KanjiWritingPracticeResult = {
			character,
			totalStrokes,
			correctStrokes: totalStrokes,
			mistakes: state.mistakes,
			totalAttempts: nextAttempts,
			accuracyPercent: calculateWritingAccuracyPercent(totalStrokes, nextAttempts),
			usedGuide: state.usedGuide
		};
		return {
			accepted: true,
			completedResult,
			state: {
				...state,
				completedStrokes: nextCompletedStrokes,
				totalAttempts: nextAttempts,
				lastOutcome: 'completed',
				lastMessage: `Selesai! Semua ${totalStrokes} goresan ${character} berhasil ditulis.`
			}
		};
	}

	return {
		accepted: true,
		completedResult: null,
		state: {
			...state,
			completedStrokes: nextCompletedStrokes,
			totalAttempts: nextAttempts,
			lastOutcome: 'correct',
			lastMessage: `Goresan ${expectedIndex + 1} benar. Lanjutkan ke goresan ${expectedIndex + 2} dari ${totalStrokes}.`
		}
	};
}
