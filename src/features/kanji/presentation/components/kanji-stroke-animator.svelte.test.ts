import { afterEach, describe, expect, it } from 'vitest';
import { flushSync, mount, unmount } from 'svelte';
import type { StrokeGuideData, StrokePoint } from '$lib/stroke/stroke-evaluator';
import KanjiStrokeAnimator from './kanji-stroke-animator.svelte';
import '../../../../routes/layout.css';

function linePoints(x1: number, y1: number, x2: number, y2: number, count = 32): StrokePoint[] {
	return Array.from({ length: count }, (_, i) => {
		const t = i / (count - 1);
		return { x: x1 + (x2 - x1) * t, y: y1 + (y2 - y1) * t };
	});
}

const sampleStrokeData: StrokeGuideData = {
	view_box: 109,
	strokes: [
		{ index: 1, path: 'M20,35 L89,35', points: linePoints(20, 35, 89, 35) },
		{ index: 2, path: 'M15,75 L94,75', points: linePoints(15, 75, 94, 75) }
	]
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

describe('KanjiStrokeAnimator', () => {
	it('renders 109x109 SVG, steps strokes, toggles numbers, and switches speed', () => {
		target = document.createElement('div');
		document.body.appendChild(target);
		mounted = mount(KanjiStrokeAnimator, {
			target,
			props: { character: '二', strokeData: sampleStrokeData }
		});
		flushSync();

		const svg = target.querySelector('svg');
		expect(svg?.getAttribute('viewBox')).toBe('0 0 109 109');
		expect(target.querySelector('[data-stroke-counter]')?.textContent?.trim()).toBe('Goresan 2 / 2');
		expect(target.querySelectorAll('[data-stroke-number]').length).toBe(2);

		// Step backward
		const prevBtn = target.querySelector('button[aria-label="Goresan sebelumnya"]') as HTMLButtonElement;
		prevBtn.click();
		flushSync();
		expect(target.querySelector('[data-stroke-counter]')?.textContent?.trim()).toBe('Goresan 1 / 2');

		// Step forward
		const nextBtn = target.querySelector('button[aria-label="Goresan berikutnya"]') as HTMLButtonElement;
		nextBtn.click();
		flushSync();
		expect(target.querySelector('[data-stroke-counter]')?.textContent?.trim()).toBe('Goresan 2 / 2');

		// Toggle numbers off
		const numberBtn = Array.from(target.querySelectorAll('button')).find((btn) =>
			btn.textContent?.includes('Nomor')
		) as HTMLButtonElement;
		numberBtn.click();
		flushSync();
		expect(target.querySelectorAll('[data-stroke-number]').length).toBe(0);

		// Switch speed to 1.5x
		const speedBtn = Array.from(target.querySelectorAll('button')).find(
			(btn) => btn.textContent?.trim() === '1.5x'
		) as HTMLButtonElement;
		speedBtn.click();
		flushSync();
		expect(speedBtn.getAttribute('aria-pressed')).toBe('true');
	});

	it('renders fallback notice when strokeData is missing', () => {
		target = document.createElement('div');
		document.body.appendChild(target);
		mounted = mount(KanjiStrokeAnimator, {
			target,
			props: { character: '学', strokeData: null }
		});
		flushSync();

		expect(target.querySelector('svg')).toBeNull();
		expect(target.textContent).toContain('Data animasi urutan goresan belum tersedia');
	});
});
