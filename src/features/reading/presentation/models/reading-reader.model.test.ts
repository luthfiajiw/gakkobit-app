import { describe, expect, it } from 'vitest';
import {
	DOKKAI_FURIGANA_STORAGE_KEY,
	gradeReadingQuiz,
	isInteractiveReadingToken,
	loadFuriganaPreference,
	makeTokenKey,
	saveFuriganaPreference,
	shouldShowTokenFurigana
} from './reading-reader.model';

function createMemoryStorage() {
	const map = new Map<string, string>();
	return {
		getItem: (key: string) => map.get(key) ?? null,
		setItem: (key: string, value: string) => {
			map.set(key, value);
		}
	};
}

describe('reading-reader.model', () => {
	it('persists and loads global furigana preference from storage', () => {
		const storage = createMemoryStorage();
		expect(loadFuriganaPreference(storage)).toBe(true);

		saveFuriganaPreference(false, storage);
		expect(storage.getItem(DOKKAI_FURIGANA_STORAGE_KEY)).toBe('false');
		expect(loadFuriganaPreference(storage)).toBe(false);

		saveFuriganaPreference(true, storage);
		expect(loadFuriganaPreference(storage)).toBe(true);
	});

	it('reveals furigana globally or per peeked token when reading exists', () => {
		const key = makeTokenKey(0, 0, 1);
		expect(shouldShowTokenFurigana({ reading: 'にほんご' }, true, new Set(), key)).toBe(true);
		expect(shouldShowTokenFurigana({ reading: 'にほんご' }, false, new Set(), key)).toBe(false);
		expect(shouldShowTokenFurigana({ reading: 'にほんご' }, false, new Set([key]), key)).toBe(true);
		expect(shouldShowTokenFurigana({ reading: '' }, true, new Set([key]), key)).toBe(false);
	});

	it('filters punctuation tokens from interactive popup triggers', () => {
		expect(
			isInteractiveReadingToken({
				surface: '。',
				base: '。',
				pos: '記号',
				gloss_id: ''
			})
		).toBe(false);
		expect(
			isInteractiveReadingToken({
				surface: '日本語',
				reading: 'にほんご',
				base: '日本語',
				pos: '名詞',
				gloss_id: 'bahasa Jepang'
			})
		).toBe(true);
	});

	it('grades comprehension quiz accurately on the client', () => {
		const questions = [
			{
				id: 'q-1',
				prompt_text: 'P1',
				options: [{ label: 'A' }, { label: 'B' }],
				correct_index: 0,
				explanation: 'Because A',
				order_index: 1
			},
			{
				id: 'q-2',
				prompt_text: 'P2',
				options: [{ label: 'A' }, { label: 'B' }],
				correct_index: 1,
				explanation: 'Because B',
				order_index: 2
			}
		];

		const partial = gradeReadingQuiz(questions, { 'q-1': 0 });
		expect(partial.allAnswered).toBe(false);
		expect(partial.correct).toBe(1);

		const complete = gradeReadingQuiz(questions, { 'q-1': 0, 'q-2': 0 });
		expect(complete.allAnswered).toBe(true);
		expect(complete.correct).toBe(1);
		expect(complete.percent).toBe(50);
		expect(complete.perQuestion['q-1'].isCorrect).toBe(true);
		expect(complete.perQuestion['q-2'].isCorrect).toBe(false);
	});
});
