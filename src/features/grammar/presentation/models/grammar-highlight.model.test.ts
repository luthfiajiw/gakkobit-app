import { describe, expect, it } from 'vitest';
import {
	annotateFuriganaHighlights,
	resolveHighlightRange,
	splitHighlightedJapanese
} from './grammar-highlight.model';

describe('grammar-highlight.model', () => {
	it('resolves explicit Unicode rune offsets and falls back to highlight_text', () => {
		expect(resolveHighlightRange('ここで食べてもいいです。', 5, 9, '')).toEqual({
			start: 5,
			end: 9
		});
		expect(resolveHighlightRange('ここで食べてもいいです。', null, null, 'てもいい')).toEqual({
			start: 5,
			end: 9
		});
		expect(resolveHighlightRange('ここで食べてもいいです。', null, null, 'ない')).toBeNull();
	});

	it('splits Japanese sentence into highlighted and plain chunks', () => {
		expect(splitHighlightedJapanese('ここで食べてもいいです。', 5, 9, '')).toEqual([
			{ text: 'ここで食べ', highlighted: false },
			{ text: 'てもいい', highlighted: true },
			{ text: 'です。', highlighted: false }
		]);
	});

	it('annotates furigana segments without breaking ruby alignment', () => {
		const segments = annotateFuriganaHighlights(
			'ここで食べてもいいです。',
			[
				{ text: 'ここで' },
				{ text: '食', reading: 'た' },
				{ text: 'べてもいいです。' }
			],
			5,
			9,
			'てもいい'
		);

		expect(segments).toEqual([
			{ text: 'ここで', reading: undefined, highlighted: false },
			{ text: '食', reading: 'た', highlighted: false },
			{ text: 'べ', highlighted: false },
			{ text: 'てもいい', highlighted: true },
			{ text: 'です。', highlighted: false }
		]);
	});
});
