import type { StrokePathData, StrokePoint } from '$lib/stroke/stroke-evaluator';

export const KANJI_ANIMATION_SPEEDS = [0.5, 1, 1.5] as const;
export type KanjiAnimationSpeed = (typeof KANJI_ANIMATION_SPEEDS)[number];

export const BASE_STROKE_DURATION_MS = 750;
export const BASE_STROKE_GAP_MS = 180;

export function computeStrokeDurationMs(speed: KanjiAnimationSpeed): number {
	return Math.round(BASE_STROKE_DURATION_MS / speed);
}

export function computeStrokeGapMs(speed: KanjiAnimationSpeed): number {
	return Math.round(BASE_STROKE_GAP_MS / speed);
}

export function clampProgress(progress: number): number {
	if (!Number.isFinite(progress)) return 0;
	return Math.max(0, Math.min(1, progress));
}

export function computeStrokeDashOffset(pathLength: number, progress: number): number {
	if (!Number.isFinite(pathLength) || pathLength <= 0) return 0;
	return pathLength * (1 - clampProgress(progress));
}

export function computeStrokeLabelPosition(stroke: StrokePathData, viewBox = 109): StrokePoint {
	const start = stroke.points[0] ?? { x: viewBox / 2, y: viewBox / 2 };
	const margin = 7;
	return {
		x: Math.max(margin, Math.min(viewBox - margin, start.x - 5)),
		y: Math.max(margin + 2, Math.min(viewBox - margin, start.y - 3))
	};
}

export function stepNextStroke(completedCount: number, totalStrokes: number): number {
	if (totalStrokes <= 0) return 0;
	return Math.min(totalStrokes, Math.max(0, completedCount) + 1);
}

export function stepPreviousStroke(completedCount: number, totalStrokes: number): number {
	if (totalStrokes <= 0) return 0;
	return Math.max(0, Math.min(totalStrokes, completedCount) - 1);
}
