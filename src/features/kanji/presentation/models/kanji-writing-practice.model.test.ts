import { describe, expect, it } from 'vitest';
import type { StrokeGuideData, StrokePoint } from '$lib/stroke/stroke-evaluator';
import {
	applyWritingPracticeStroke,
	calculateWritingAccuracyPercent,
	createWritingPracticeState,
	markGuideVisible
} from './kanji-writing-practice.model';

function linePoints(x1: number, y1: number, x2: number, y2: number, count = 32): StrokePoint[] {
	return Array.from({ length: count }, (_, i) => {
		const t = i / (count - 1);
		return {
			x: x1 + (x2 - x1) * t,
			y: y1 + (y2 - y1) * t
		};
	});
}

const twoStrokeGuide: StrokeGuideData = {
	view_box: 109,
	strokes: [
		{ index: 1, path: 'M20,35 L89,35', points: linePoints(20, 35, 89, 35) },
		{ index: 2, path: 'M15,75 L94,75', points: linePoints(15, 75, 94, 75) }
	]
};

describe('kanji-writing-practice.model', () => {
	it('evaluates valid strokes in order and computes 100% accuracy on clean completion', () => {
		const initial = createWritingPracticeState(true);

		const step1 = applyWritingPracticeStroke(
			initial,
			twoStrokeGuide,
			twoStrokeGuide.strokes[0].points,
			'二'
		);
		expect(step1.accepted).toBe(true);
		expect(step1.completedResult).toBeNull();
		expect(step1.state.completedStrokes).toHaveLength(1);
		expect(step1.state.lastOutcome).toBe('correct');

		const step2 = applyWritingPracticeStroke(
			step1.state,
			twoStrokeGuide,
			twoStrokeGuide.strokes[1].points,
			'二'
		);
		expect(step2.accepted).toBe(true);
		expect(step2.state.lastOutcome).toBe('completed');
		expect(step2.completedResult).toEqual({
			character: '二',
			totalStrokes: 2,
			correctStrokes: 2,
			mistakes: 0,
			totalAttempts: 2,
			accuracyPercent: 100,
			usedGuide: true
		});
	});

	it('rejects reversed or out-of-order strokes and reflects mistakes in accuracy summary', () => {
		const initial = createWritingPracticeState(false);

		const wrongDirection = applyWritingPracticeStroke(
			initial,
			twoStrokeGuide,
			[...twoStrokeGuide.strokes[0].points].reverse(),
			'二'
		);
		expect(wrongDirection.accepted).toBe(false);
		expect(wrongDirection.state.mistakes).toBe(1);
		expect(wrongDirection.state.totalAttempts).toBe(1);
		expect(wrongDirection.state.lastOutcome).toBe('incorrect');

		const firstOk = applyWritingPracticeStroke(
			wrongDirection.state,
			twoStrokeGuide,
			twoStrokeGuide.strokes[0].points,
			'二'
		);
		expect(firstOk.accepted).toBe(true);

		const secondOk = applyWritingPracticeStroke(
			firstOk.state,
			twoStrokeGuide,
			twoStrokeGuide.strokes[1].points,
			'二'
		);
		expect(secondOk.completedResult).toEqual({
			character: '二',
			totalStrokes: 2,
			correctStrokes: 2,
			mistakes: 1,
			totalAttempts: 3,
			accuracyPercent: 67,
			usedGuide: false
		});
	});

	it('marks usedGuide once guide is turned on mid-attempt', () => {
		const startedBlank = createWritingPracticeState(false);
		expect(startedBlank.usedGuide).toBe(false);
		const afterToggle = markGuideVisible(startedBlank, true);
		expect(afterToggle.usedGuide).toBe(true);
		expect(calculateWritingAccuracyPercent(4, 5)).toBe(80);
	});
});
