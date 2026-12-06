import { afterEach, describe, expect, it, vi } from 'vitest';
import { flushSync, mount, unmount } from 'svelte';
import type { GrammarExample } from '../../domain/entities/grammar.entity';
import GrammarExercises from './grammar-exercises.svelte';
import '../../../../routes/layout.css';

const sampleExamples: GrammarExample[] = [
	{
		id: 'ex-1',
		japanese: 'ここで食べてもいいです。',
		furigana: [{ text: 'ここで食べてもいいです。' }],
		indonesian: 'Boleh makan di sini.',
		highlight_text: 'てもいい',
		highlight_start: 5,
		highlight_end: 9,
		tokens: ['ここ', 'で', '食べて', 'も', 'いい', 'です'],
		distractors: ['は'],
		order_index: 1
	}
];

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

describe('GrammarExercises', () => {
	it('solves sentence-order exercise, calls onPracticeComplete, and switches to JLPT star tab', () => {
		target = document.createElement('div');
		document.body.appendChild(target);
		const onPracticeComplete = vi.fn();

		mounted = mount(GrammarExercises, {
			target,
			props: { examples: sampleExamples, onPracticeComplete }
		});
		flushSync();

		const pool = target.querySelector('[data-order-chip-pool]')!;
		const expectedOrder = ['ここ', 'で', '食べて', 'も', 'いい', 'です'];
		for (const token of expectedOrder) {
			const btn = Array.from(pool.querySelectorAll('button')).find(
				(el) => el.textContent?.trim() === token && !el.disabled
			) as HTMLButtonElement;
			expect(btn).toBeDefined();
			btn.click();
			flushSync();
		}

		const checkBtn = Array.from(target.querySelectorAll('button')).find(
			(el) => el.textContent?.trim() === 'Periksa Jawaban'
		) as HTMLButtonElement;
		checkBtn.click();
		flushSync();

		expect(target.querySelector('[data-order-feedback="correct"]')).not.toBeNull();
		expect(onPracticeComplete).toHaveBeenCalledTimes(1);

		// Switch to JLPT ★ tab
		const starTab = Array.from(target.querySelectorAll('button[role="tab"]')).find((el) =>
			el.textContent?.includes('Soal ★ JLPT')
		) as HTMLButtonElement;
		starTab.click();
		flushSync();

		expect(target.querySelector('[data-exercise-mode="star"]')).not.toBeNull();
		expect(target.querySelectorAll('[data-star-slot]').length).toBe(4);
		expect(target.querySelector('[data-is-star="true"]')).not.toBeNull();
	});
});
