import { describe, expect, it } from 'vitest';
import {
	KANJI_ANIMATION_SPEEDS,
	computeStrokeDashOffset,
	computeStrokeDurationMs,
	computeStrokeGapMs,
	computeStrokeLabelPosition,
	stepNextStroke,
	stepPreviousStroke
} from './kanji-stroke-animator.model';

describe('kanji-stroke-animator.model', () => {
	it('computes stroke duration and gap scaled by speed option', () => {
		expect(KANJI_ANIMATION_SPEEDS).toEqual([0.5, 1, 1.5]);
		expect(computeStrokeDurationMs(0.5)).toBe(1500);
		expect(computeStrokeDurationMs(1)).toBe(750);
		expect(computeStrokeDurationMs(1.5)).toBe(500);

		expect(computeStrokeGapMs(0.5)).toBe(360);
		expect(computeStrokeGapMs(1)).toBe(180);
		expect(computeStrokeGapMs(1.5)).toBe(120);
	});

	it('computes stroke-dashoffset cleanly across [0, 1] progress bounds', () => {
		expect(computeStrokeDashOffset(100, 0)).toBe(100);
		expect(computeStrokeDashOffset(100, 0.25)).toBe(75);
		expect(computeStrokeDashOffset(100, 1)).toBe(0);
		expect(computeStrokeDashOffset(100, 1.5)).toBe(0);
		expect(computeStrokeDashOffset(100, -0.5)).toBe(100);
		expect(computeStrokeDashOffset(0, 0.5)).toBe(0);
	});

	it('clamps stroke number label positions safely inside viewBox margins', () => {
		const topLeft = computeStrokeLabelPosition(
			{ path: 'M0,0 L10,10', points: [{ x: 1, y: 1 }] },
			109
		);
		expect(topLeft.x).toBeGreaterThanOrEqual(7);
		expect(topLeft.y).toBeGreaterThanOrEqual(9);

		const bottomRight = computeStrokeLabelPosition(
			{ path: 'M108,108 L90,90', points: [{ x: 108, y: 108 }] },
			109
		);
		expect(bottomRight.x).toBeLessThanOrEqual(102);
		expect(bottomRight.y).toBeLessThanOrEqual(102);
	});

	it('steps next and previous stroke counts within bounds', () => {
		expect(stepNextStroke(0, 4)).toBe(1);
		expect(stepNextStroke(3, 4)).toBe(4);
		expect(stepNextStroke(4, 4)).toBe(4);

		expect(stepPreviousStroke(4, 4)).toBe(3);
		expect(stepPreviousStroke(1, 4)).toBe(0);
		expect(stepPreviousStroke(0, 4)).toBe(0);
	});
});
