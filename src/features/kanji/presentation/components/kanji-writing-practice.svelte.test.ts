import { afterEach, describe, expect, it, vi } from 'vitest';
import { flushSync, mount, unmount } from 'svelte';
import type { StrokeGuideData, StrokePoint } from '$lib/stroke/stroke-evaluator';
import KanjiWritingPractice from './kanji-writing-practice.svelte';
import '../../../../routes/layout.css';

function linePoints(x1: number, y1: number, x2: number, y2: number, count = 32): StrokePoint[] {
	return Array.from({ length: count }, (_, i) => {
		const t = i / (count - 1);
		return { x: x1 + (x2 - x1) * t, y: y1 + (y2 - y1) * t };
	});
}

const oneStrokeGuide: StrokeGuideData = {
	view_box: 109,
	strokes: [{ index: 1, path: 'M15,54.5 L94,54.5', points: linePoints(15, 54.5, 94, 54.5) }]
};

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

function drawStrokeOnSvg(svg: SVGSVGElement, points: StrokePoint[]) {
	const rect = svg.getBoundingClientRect();
	const toClient = (pt: StrokePoint) => ({
		clientX: rect.left + (pt.x / 109) * rect.width,
		clientY: rect.top + (pt.y / 109) * rect.height
	});

	const first = toClient(points[0]);
	svg.dispatchEvent(
		new PointerEvent('pointerdown', {
			pointerId: 1,
			bubbles: true,
			...first
		})
	);
	flushSync();

	for (let i = 1; i < points.length - 1; i++) {
		svg.dispatchEvent(
			new PointerEvent('pointermove', {
				pointerId: 1,
				bubbles: true,
				...toClient(points[i])
			})
		);
	}
	flushSync();

	const last = toClient(points[points.length - 1]);
	svg.dispatchEvent(
		new PointerEvent('pointerup', {
			pointerId: 1,
			bubbles: true,
			...last
		})
	);
	flushSync();
}

describe('KanjiWritingPractice', () => {
	it('toggles guide visibility, rejects wrong direction, accepts correct stroke, fires onComplete, and resets', () => {
		target = document.createElement('div');
		target.style.width = '320px';
		document.body.appendChild(target);
		const onComplete = vi.fn();

		mounted = mount(KanjiWritingPractice, {
			target,
			props: {
				character: '一',
				strokeData: oneStrokeGuide,
				onComplete
			}
		});
		flushSync();

		expect(target.querySelector('[data-writing-guide="visible"]')).not.toBeNull();

		// Toggle guide off
		const toggleBtn = Array.from(target.querySelectorAll('button')).find((btn) =>
			btn.textContent?.includes('Sembunyikan Panduan')
		) as HTMLButtonElement;
		toggleBtn.click();
		flushSync();
		expect(target.querySelector('[data-writing-guide="visible"]')).toBeNull();

		const svg = target.querySelector('svg[data-writing-canvas]') as SVGSVGElement;

		// Draw reversed stroke -> rejected
		drawStrokeOnSvg(svg, [...oneStrokeGuide.strokes[0].points].reverse());
		const feedbackEl = target.querySelector('[data-writing-feedback]');
		expect(feedbackEl?.getAttribute('data-writing-feedback')).toBe('incorrect');
		expect(onComplete).not.toHaveBeenCalled();

		// Draw correct stroke -> accepted & completed
		drawStrokeOnSvg(svg, oneStrokeGuide.strokes[0].points);
		expect(target.querySelector('[data-writing-summary]')).not.toBeNull();
		expect(target.textContent).toContain('Akurasi 50%');
		expect(onComplete).toHaveBeenCalledTimes(1);
		expect(onComplete).toHaveBeenCalledWith(
			expect.objectContaining({
				character: '一',
				totalStrokes: 1,
				correctStrokes: 1,
				mistakes: 1,
				accuracyPercent: 50
			})
		);

		// Reset clears summary and progress
		const resetBtn = Array.from(target.querySelectorAll('button')).find((btn) =>
			btn.textContent?.includes('Ulangi')
		) as HTMLButtonElement;
		resetBtn.click();
		flushSync();
		expect(target.querySelector('[data-writing-summary]')).toBeNull();
		expect(target.querySelector('[data-writing-progress]')?.textContent?.trim()).toBe('Goresan 0 / 1');
	});
});
