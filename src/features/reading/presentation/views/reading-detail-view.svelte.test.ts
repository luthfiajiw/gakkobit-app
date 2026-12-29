import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { flushSync, mount, unmount } from 'svelte';
import type { ReadingDetail } from '../../domain/entities/reading.entity';
import { DOKKAI_FURIGANA_STORAGE_KEY } from '../models/reading-reader.model';
import ReadingDetailView from './reading-detail-view.svelte';
import '../../../../routes/layout.css';

const mock = vi.hoisted(() => ({
	completePractice: vi.fn(),
	checkReadingAnswers: vi.fn(),
	toastSuccess: vi.fn()
}));

vi.mock('$app/paths', () => ({ resolve: (path: string) => path }));
vi.mock('$app/state', () => ({ page: { url: new URL('http://localhost/dokkai/r-1') } }));
vi.mock('$dependencies/activity.dependency', () => ({
	activityRepository: { completePractice: mock.completePractice }
}));
vi.mock('$dependencies/jlpt.dependency', () => ({
	checkJlptReadingAnswersUseCase: { exec: mock.checkReadingAnswers }
}));
vi.mock('svelte-sonner', () => ({
	toast: { success: mock.toastSuccess }
}));

const sampleDetail: ReadingDetail = {
	id: 'r-1',
	title: 'Belajar Bahasa Jepang',
	level: 'N5',
	order_index: 1,
	body_raw: '日本語を勉強します。',
	char_count: 10,
	annotation: {
		paragraphs: [
			{
				index: 0,
				sentences: [
					{
						text: '日本語を勉強します。',
						tokens: [
							{
								surface: '日本語',
								reading: 'にほんご',
								base: '日本語',
								pos: '名詞',
								gloss_id: 'bahasa Jepang',
								vocabulary_id: 'v-1'
							},
							{
								surface: 'を',
								base: 'を',
								pos: '助詞',
								gloss_id: ''
							},
							{
								surface: '勉強',
								reading: 'べんきょう',
								base: '勉強',
								pos: '名詞',
								gloss_id: 'belajar'
							},
							{
								surface: 'します',
								base: 'する',
								pos: '動詞',
								gloss_id: 'melakukan'
							},
							{
								surface: '。',
								base: '。',
								pos: '記号',
								gloss_id: ''
							}
						]
					}
				]
			}
		]
	},
	translations: ['Saya belajar bahasa Jepang.'],
	questions: [
		{
			id: 'q-1',
			prompt_text: 'Apa yang dipelajari?',
			options: [{ label: 'Bahasa Jepang' }, { label: 'Matematika' }],
			correct_index: 0,
			explanation: 'Teks menyebut 日本語.',
			order_index: 1
		}
	],
	completed_ever: false,
	completed_today: false,
	created_at: '2026-05-10T10:00:00Z',
	updated_at: '2026-05-10T10:00:00Z'
};

let mounted: ReturnType<typeof mount> | null = null;
let target: HTMLDivElement | null = null;

beforeEach(() => {
	localStorage.removeItem(DOKKAI_FURIGANA_STORAGE_KEY);
	mock.completePractice.mockReset();
	mock.checkReadingAnswers.mockReset();
	mock.checkReadingAnswers.mockResolvedValue({ total: 1, correct_count: 1, results: [] });
	mock.completePractice.mockResolvedValue({
		recorded: true,
		kind: 'reading_complete',
		item_id: 'r-1',
		xp_awarded: 2,
		today_xp: 2,
		daily_xp_goal: 20,
		current_streak: 1
	});
});

afterEach(() => {
	if (mounted) {
		unmount(mounted);
		mounted = null;
	}
	target?.remove();
	target = null;
});

describe('ReadingDetailView', () => {
	it('toggles furigana with localStorage persistence, opens token popup, and grades quiz', async () => {
		target = document.createElement('div');
		document.body.appendChild(target);
		mounted = mount(ReadingDetailView, {
			target,
			props: { detail: sampleDetail }
		});
		flushSync();

		// Global furigana starts ON
		expect(target.querySelectorAll('ruby').length).toBeGreaterThanOrEqual(2);

		// Toggle global furigana OFF
		const toggleBtn = target.querySelector('[data-furigana-toggle]') as HTMLButtonElement;
		toggleBtn.click();
		flushSync();
		expect(localStorage.getItem(DOKKAI_FURIGANA_STORAGE_KEY)).toBe('false');
		expect(target.querySelectorAll('ruby').length).toBe(0);

		// Click first token -> peeks its furigana AND shows popup with Kotoba match
		const firstToken = target.querySelector('[data-reading-token="0:0:0"]') as HTMLButtonElement;
		firstToken.click();
		flushSync();
		expect(target.querySelectorAll('ruby').length).toBe(1);
		const popup = target.querySelector('[data-token-popup]');
		expect(popup?.textContent).toContain('bahasa Jepang');
		expect(popup?.querySelector('[data-kotoba-match]')).not.toBeNull();

		// Answer quiz and submit
		const firstOption = target.querySelector(
			'[data-reading-question="q-1"] button[role="radio"]'
		) as HTMLButtonElement;
		firstOption.click();
		flushSync();

		const submitBtn = Array.from(target.querySelectorAll('button')).find(
			(btn) => btn.textContent?.trim() === 'Periksa Jawaban'
		) as HTMLButtonElement;
		submitBtn.click();
		await vi.waitFor(() => expect(target?.querySelector('[data-quiz-score]')).not.toBeNull());

		expect(target.querySelector('[data-quiz-score]')?.textContent).toContain('1/1 (100%)');
		expect(target.querySelector('[data-question-explanation]')?.textContent).toContain('日本語');
		expect(mock.completePractice).toHaveBeenCalledWith({
			kind: 'reading_complete',
			item_id: 'r-1'
		});
		expect(mock.checkReadingAnswers).toHaveBeenCalledWith(
			'r-1',
			[{ question_id: 'q-1', selected_index: 0 }],
			expect.any(String)
		);
	});
});
