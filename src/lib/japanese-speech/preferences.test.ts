import { describe, expect, it, vi } from 'vitest';
import {
	createJapaneseSpeechPreferencesStore,
	DEFAULT_JAPANESE_SPEECH_PREFERENCES,
	JAPANESE_SPEECH_STORAGE_KEY,
	loadJapaneseSpeechPreferences,
	parseJapaneseSpeechPreferences,
	saveJapaneseSpeechPreferences,
	type SpeechStorage
} from './preferences';

function memoryStorage(initial: Record<string, string> = {}): SpeechStorage & {
	data: Map<string, string>;
} {
	const data = new Map(Object.entries(initial));
	return {
		data,
		getItem: (key) => data.get(key) ?? null,
		setItem: (key, value) => {
			data.set(key, value);
		}
	};
}

describe('Japanese speech preferences', () => {
	it('returns safe defaults when raw value is empty, invalid JSON, or contains unsupported values', () => {
		expect(parseJapaneseSpeechPreferences(null)).toEqual(DEFAULT_JAPANESE_SPEECH_PREFERENCES);
		expect(parseJapaneseSpeechPreferences('not-json')).toEqual(DEFAULT_JAPANESE_SPEECH_PREFERENCES);
		expect(
			parseJapaneseSpeechPreferences(JSON.stringify({ voice: 'en-US-JennyNeural', rate: 2.5 }))
		).toEqual(DEFAULT_JAPANESE_SPEECH_PREFERENCES);
		expect(
			parseJapaneseSpeechPreferences(JSON.stringify({ voice: 'ja-JP-KeitaNeural', rate: 'fast' }))
		).toEqual({
			voice: 'ja-JP-KeitaNeural',
			rate: 1.0
		});
		expect(parseJapaneseSpeechPreferences(JSON.stringify({ voice: 'invalid', rate: 0.8 }))).toEqual(
			{
				voice: 'ja-JP-NanamiNeural',
				rate: 0.8
			}
		);
	});

	it('is SSR-safe when storage is null or throws', () => {
		expect(loadJapaneseSpeechPreferences(null)).toEqual(DEFAULT_JAPANESE_SPEECH_PREFERENCES);
		expect(() =>
			saveJapaneseSpeechPreferences({ voice: 'ja-JP-KeitaNeural', rate: 0.8 }, null)
		).not.toThrow();

		const brokenStorage: SpeechStorage = {
			getItem: () => {
				throw new Error('blocked');
			},
			setItem: () => {
				throw new Error('quota');
			}
		};
		expect(loadJapaneseSpeechPreferences(brokenStorage)).toEqual(
			DEFAULT_JAPANESE_SPEECH_PREFERENCES
		);
		expect(() =>
			saveJapaneseSpeechPreferences({ voice: 'ja-JP-KeitaNeural', rate: 0.8 }, brokenStorage)
		).not.toThrow();
	});

	it('persists updates to storage and notifies subscribers on hydrate and change', () => {
		const storage = memoryStorage({
			[JAPANESE_SPEECH_STORAGE_KEY]: JSON.stringify({
				voice: 'ja-JP-KeitaNeural',
				rate: 0.8
			})
		});
		const store = createJapaneseSpeechPreferencesStore(() => storage);
		const seen: Array<{ voice: string; rate: number }> = [];
		const unsubscribe = store.subscribe((value) => seen.push(value));

		expect(seen).toEqual([{ voice: 'ja-JP-NanamiNeural', rate: 1.0 }]);

		const hydrated = store.hydrate();
		expect(hydrated).toEqual({ voice: 'ja-JP-KeitaNeural', rate: 0.8 });
		expect(seen[seen.length - 1]).toEqual({ voice: 'ja-JP-KeitaNeural', rate: 0.8 });

		store.setVoice('ja-JP-NanamiNeural');
		expect(store.get()).toEqual({ voice: 'ja-JP-NanamiNeural', rate: 0.8 });
		expect(JSON.parse(storage.data.get(JAPANESE_SPEECH_STORAGE_KEY)!)).toEqual({
			voice: 'ja-JP-NanamiNeural',
			rate: 0.8
		});

		store.setRate(1.0);
		expect(store.get()).toEqual({ voice: 'ja-JP-NanamiNeural', rate: 1.0 });

		unsubscribe();
		const listener = vi.fn();
		store.subscribe(listener);
		expect(listener).toHaveBeenCalledWith({ voice: 'ja-JP-NanamiNeural', rate: 1.0 });
	});
});
