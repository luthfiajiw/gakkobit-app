import { afterEach, describe, expect, it, vi } from 'vitest';
import { render } from 'vitest-browser-svelte';
import { tick } from 'svelte';
import type { SynthesizedSpeech } from '$lib/lesson-speech/azure';
import LessonReader from './lesson-reader.svelte';
import './course-lesson-content.css';

const mock = vi.hoisted(() => ({
	requests: [] as {
		signal: AbortSignal;
		resolve: (speech: SynthesizedSpeech) => void;
		reject: (error: Error) => void;
	}[]
}));
vi.mock('$lib/lesson-speech/azure', () => ({
	AzureLessonSpeech: class {
		synthesize(_text: string, _voice: string, signal: AbortSignal) {
			return new Promise<SynthesizedSpeech>((resolve, reject) => {
				mock.requests.push({ signal, resolve, reject });
			});
		}
	}
}));

afterEach(() => {
	mock.requests.length = 0;
	vi.unstubAllGlobals();
});

it('keeps gaps around authored content and lays out odd card rows without stretching them', async () => {
	const cards =
		'<div style="flex: 1 1 45%; min-width: 200px"><p style="margin-bottom: 1rem">きっぷ</p></div>'.repeat(
			3
		);
	const view = await render(LessonReader, {
		lessonId: 'spacing',
		content: `<section style="padding:1.75rem;margin-bottom:24px">
			<h2 style="margin:0">Contoh Penerapan</h2>
			<div style="display:flex;flex-wrap:wrap;gap:1rem">${cards}</div>
		</section>
		<section style="padding:1.75rem;margin-bottom:24px">
			<h2 style="margin:0">Perbandingan</h2>
			<p style="margin:0">Cara membaca</p>
			<div style="background-color:#F6EEEA;border-radius:8px;border:1px solid #EDDCD4">
				<p style="margin:0 0 1rem">Aspek</p>
				<div style="display:flex;flex-wrap:wrap;gap:1rem">${cards}</div>
			</div>
		</section>
		<section>
			<h2>Rumus</h2>
			<div style="display:flex;flex-wrap:wrap">
				<div style="flex:1 1 calc((450px - 100%) * 999)">する</div>
				<span>+</span>
				<div style="flex:1 1 calc((450px - 100%) * 999)">こと</div>
			</div>
		</section>`
	});
	const root = view.container.querySelector<HTMLElement>('.course-lesson-html')!;
	const [examples, comparison, formula] = Array.from(root.children) as HTMLElement[];
	const [heading, grid] = Array.from(examples.children) as HTMLElement[];
	const [comparisonHeading, intro, panel] = Array.from(comparison.children) as HTMLElement[];
	const [a, b, c] = Array.from(grid.children) as HTMLElement[];
	const gap = (above: HTMLElement, below: HTMLElement) =>
		below.getBoundingClientRect().top - above.getBoundingClientRect().bottom;

	root.style.inlineSize = '900px';
	expect(gap(heading, grid)).toBeGreaterThanOrEqual(16);
	expect(gap(examples, comparison)).toBeGreaterThanOrEqual(24);
	expect(gap(comparisonHeading, intro)).toBeGreaterThanOrEqual(16);
	expect(gap(intro, panel)).toBeGreaterThanOrEqual(16);
	expect(getComputedStyle(panel).paddingInlineStart).toBe('16px');
	expect(getComputedStyle(a.firstElementChild!).marginBottom).toBe('0px');
	expect(a.getBoundingClientRect().top).toBe(b.getBoundingClientRect().top);
	expect(gap(a, c)).toBeGreaterThanOrEqual(16);
	expect(c.getBoundingClientRect().width).toBe(a.getBoundingClientRect().width);
	expect(getComputedStyle(formula.lastElementChild!).display).toBe('flex');

	root.style.inlineSize = '320px';
	expect(gap(a, b)).toBeGreaterThanOrEqual(16);
	expect(c.getBoundingClientRect().width).toBe(grid.getBoundingClientRect().width);
	expect(parseFloat(getComputedStyle(examples).paddingInlineStart)).toBeLessThan(28);
	expect(root.scrollWidth).toBe(root.clientWidth);
});
describe('LessonReader component lifecycle', () => {
	it('rebuilds mappings and cancels speech on lesson/content changes and unmount', async () => {
		const decode = vi.fn();
		const close = vi.fn(async () => {});
		vi.stubGlobal(
			'AudioContext',
			class {
				resume = vi.fn(async () => {});
				close = close;
				decodeAudioData = decode;
			}
		);
		const view = await render(LessonReader, {
			lessonId: 'one',
			content: '<section><p>Materi pertama</p></section>'
		});
		const button = view.container.querySelector<HTMLButtonElement>('[data-scope="block"]')!;
		expect(button).not.toBeNull();
		button.click();
		await vi.waitFor(() => expect(mock.requests).toHaveLength(1));
		expect(button.getAttribute('aria-busy')).toBe('true');
		await view.rerender({ lessonId: 'two', content: '<p>Materi kedua</p>' });
		expect(mock.requests[0].signal.aborted).toBe(true);
		mock.requests[0].resolve({ audio: new ArrayBuffer(8), words: [] });
		await tick();
		expect(decode).not.toHaveBeenCalled();
		const next = view.container.querySelector<HTMLButtonElement>('[data-scope="block"]')!;
		expect(next.getAttribute('aria-label')).toContain('Materi kedua');
		next.click();
		await vi.waitFor(() => expect(mock.requests).toHaveLength(2));
		await view.unmount();
		expect(mock.requests[1].signal.aborted).toBe(true);
		mock.requests[1].resolve({ audio: new ArrayBuffer(8), words: [] });
		expect(close).toHaveBeenCalledTimes(2);
	});

	it('shows an accessible failure and retries only after the user asks', async () => {
		vi.stubGlobal(
			'AudioContext',
			class {
				resume = vi.fn(async () => {});
				close = vi.fn(async () => {});
			}
		);
		const view = await render(LessonReader, { lessonId: 'one', content: '<p>Materi</p>' });
		view.container.querySelector<HTMLButtonElement>('[data-scope="block"]')!.click();
		await vi.waitFor(() => expect(mock.requests).toHaveLength(1));
		mock.requests[0].reject(new Error('Fitur baca lesson belum dikonfigurasi.'));
		await vi.waitFor(() =>
			expect(view.container.querySelector('[role="alert"]')?.textContent).toContain(
				'belum dikonfigurasi'
			)
		);
		expect(mock.requests).toHaveLength(1);
		(view.container.querySelector('[role="alert"] button') as HTMLButtonElement).click();
		await vi.waitFor(() => expect(mock.requests).toHaveLength(2));
		await view.unmount();
		mock.requests[1].reject(new DOMException('Aborted', 'AbortError'));
	});
});
