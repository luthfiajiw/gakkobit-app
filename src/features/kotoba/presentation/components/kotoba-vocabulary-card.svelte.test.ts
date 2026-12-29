import { afterEach, describe, expect, it, vi } from 'vitest';
import { flushSync, mount, unmount } from 'svelte';
import type { KotobaVocabulary } from '$features/kotoba/domain/entities/kotoba.entity';
import KotobaVocabularyCard from './kotoba-vocabulary-card.svelte';
import '../../../../routes/layout.css';

const baseVocabulary: KotobaVocabulary = {
	id: 'vocab-1',
	kanji: 'Tシャツ',
	hiragana: 'てぃーしゃつ',
	furigana: [{ text: 'Tシャツ', reading: 'てぃーしゃつ' }],
	romaji: 'tiishatsu',
	translation: 'kaus',
	type: 'noun',
	example: {
		japanese: '今日は暑いのでTシャツを着ます。',
		indonesian: 'Hari ini panas, jadi saya memakai kaus.'
	}
};

let mounted: ReturnType<typeof mount> | null = null;
let target: HTMLDivElement | null = null;

function renderCard(props: Partial<Parameters<typeof KotobaVocabularyCard>[1]> = {}) {
	target = document.createElement('div');
	document.body.appendChild(target);
	mounted = mount(KotobaVocabularyCard, {
		target,
		props: {
			vocabulary: baseVocabulary,
			number: 1,
			isPlaying: false,
			isLoading: false,
			onPlay: vi.fn(),
			...props
		}
	});
	flushSync();
}

afterEach(() => {
	if (mounted) {
		unmount(mounted);
		mounted = null;
	}
	target?.remove();
	target = null;
});

describe('KotobaVocabularyCard', () => {
	it('renders example TTS button alongside mic button and triggers onPlayExample', () => {
		const onPlayExample = vi.fn();
		const onPracticeExample = vi.fn();
		renderCard({ onPlayExample, onPracticeExample });

		const micButton = target?.querySelector(
			'[data-practice-kotoba-example="vocab-1"]'
		) as HTMLButtonElement | null;
		const playButton = target?.querySelector(
			'[data-play-kotoba-example="vocab-1"]'
		) as HTMLButtonElement | null;

		expect(micButton).not.toBeNull();
		expect(playButton).not.toBeNull();
		expect(playButton?.getAttribute('aria-label')).toBe(
			'Dengarkan contoh kalimat tiishatsu'
		);
		expect(playButton?.getAttribute('aria-pressed')).toBe('false');
		expect(playButton?.getAttribute('aria-busy')).toBe('false');

		playButton?.click();
		expect(onPlayExample).toHaveBeenCalledTimes(1);
	});

	it('reflects loading state on the example TTS button', () => {
		renderCard({
			isExampleLoading: true,
			isExamplePlaying: false,
			onPlayExample: vi.fn()
		});

		const loadingButton = target?.querySelector('[data-play-kotoba-example="vocab-1"]');
		expect(loadingButton?.getAttribute('aria-busy')).toBe('true');
		expect(loadingButton?.getAttribute('aria-pressed')).toBe('true');
		expect(loadingButton?.getAttribute('aria-label')).toBe(
			'Memuat pelafalan contoh kalimat tiishatsu'
		);
	});

	it('reflects playing state on the example TTS button', () => {
		renderCard({
			isExampleLoading: false,
			isExamplePlaying: true,
			onPlayExample: vi.fn()
		});

		const playingButton = target?.querySelector('[data-play-kotoba-example="vocab-1"]');
		expect(playingButton?.getAttribute('aria-busy')).toBe('false');
		expect(playingButton?.getAttribute('aria-pressed')).toBe('true');
		expect(playingButton?.getAttribute('aria-label')).toBe(
			'Hentikan contoh kalimat tiishatsu'
		);
	});

	it('hides example action buttons when example.japanese is empty', () => {
		renderCard({
			vocabulary: {
				...baseVocabulary,
				example: { japanese: '   ', indonesian: '' }
			},
			onPlayExample: vi.fn(),
			onPracticeExample: vi.fn()
		});

		expect(target?.querySelector('[data-practice-kotoba-example="vocab-1"]')).toBeNull();
		expect(target?.querySelector('[data-play-kotoba-example="vocab-1"]')).toBeNull();
	});
});
