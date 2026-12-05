export type JapaneseSpeechVoice = 'ja-JP-NanamiNeural' | 'ja-JP-KeitaNeural';
export type JapaneseSpeechRate = 1.0 | 0.8;

export interface JapaneseSpeechPreferences {
	voice: JapaneseSpeechVoice;
	rate: JapaneseSpeechRate;
}

export interface JapaneseSpeechVoiceOption {
	value: JapaneseSpeechVoice;
	label: string;
}

export interface JapaneseSpeechRateOption {
	value: JapaneseSpeechRate;
	label: string;
}

export const JAPANESE_SPEECH_STORAGE_KEY = 'gakkobit:japanese-speech-preferences';

export const DEFAULT_JAPANESE_SPEECH_PREFERENCES: JapaneseSpeechPreferences = {
	voice: 'ja-JP-NanamiNeural',
	rate: 1.0
};

export const JAPANESE_SPEECH_VOICES: readonly JapaneseSpeechVoiceOption[] = [
	{ value: 'ja-JP-NanamiNeural', label: 'Wanita' },
	{ value: 'ja-JP-KeitaNeural', label: 'Pria' }
] as const;

export const JAPANESE_SPEECH_RATES: readonly JapaneseSpeechRateOption[] = [
	{ value: 1.0, label: 'Normal' },
	{ value: 0.8, label: 'Lambat' }
] as const;

export function isJapaneseSpeechVoice(value: unknown): value is JapaneseSpeechVoice {
	return value === 'ja-JP-NanamiNeural' || value === 'ja-JP-KeitaNeural';
}

export function isJapaneseSpeechRate(value: unknown): value is JapaneseSpeechRate {
	return value === 1.0 || value === 0.8;
}

export function parseJapaneseSpeechPreferences(raw: string | null): JapaneseSpeechPreferences {
	if (!raw) return { ...DEFAULT_JAPANESE_SPEECH_PREFERENCES };
	try {
		const parsed = JSON.parse(raw) as Record<string, unknown> | null;
		if (!parsed || typeof parsed !== 'object') {
			return { ...DEFAULT_JAPANESE_SPEECH_PREFERENCES };
		}
		return {
			voice: isJapaneseSpeechVoice(parsed.voice)
				? parsed.voice
				: DEFAULT_JAPANESE_SPEECH_PREFERENCES.voice,
			rate: isJapaneseSpeechRate(parsed.rate)
				? parsed.rate
				: DEFAULT_JAPANESE_SPEECH_PREFERENCES.rate
		};
	} catch {
		return { ...DEFAULT_JAPANESE_SPEECH_PREFERENCES };
	}
}

export type SpeechStorage = Pick<Storage, 'getItem' | 'setItem'>;

function resolveDefaultStorage(): SpeechStorage | null {
	if (typeof window === 'undefined') return null;
	try {
		return window.localStorage;
	} catch {
		return null;
	}
}

export function loadJapaneseSpeechPreferences(
	storage: SpeechStorage | null = resolveDefaultStorage()
): JapaneseSpeechPreferences {
	if (!storage) return { ...DEFAULT_JAPANESE_SPEECH_PREFERENCES };
	try {
		return parseJapaneseSpeechPreferences(storage.getItem(JAPANESE_SPEECH_STORAGE_KEY));
	} catch {
		return { ...DEFAULT_JAPANESE_SPEECH_PREFERENCES };
	}
}

export function saveJapaneseSpeechPreferences(
	preferences: JapaneseSpeechPreferences,
	storage: SpeechStorage | null = resolveDefaultStorage()
): void {
	if (!storage) return;
	try {
		storage.setItem(JAPANESE_SPEECH_STORAGE_KEY, JSON.stringify(preferences));
	} catch {
		// Ignore storage write errors (e.g. private browsing / quota exceeded).
	}
}

export interface JapaneseSpeechPreferencesStore {
	subscribe: (run: (value: JapaneseSpeechPreferences) => void) => () => void;
	get: () => JapaneseSpeechPreferences;
	hydrate: () => JapaneseSpeechPreferences;
	set: (next: Partial<JapaneseSpeechPreferences>) => JapaneseSpeechPreferences;
	setVoice: (voice: JapaneseSpeechVoice) => JapaneseSpeechPreferences;
	setRate: (rate: JapaneseSpeechRate) => JapaneseSpeechPreferences;
	reset: () => JapaneseSpeechPreferences;
}

export function createJapaneseSpeechPreferencesStore(
	getStorage: () => SpeechStorage | null = resolveDefaultStorage
): JapaneseSpeechPreferencesStore {
	let current: JapaneseSpeechPreferences = { ...DEFAULT_JAPANESE_SPEECH_PREFERENCES };
	let hydrated = false;
	const subscribers = new Set<(value: JapaneseSpeechPreferences) => void>();

	const notify = () => {
		const snapshot = { ...current };
		for (const run of subscribers) {
			run(snapshot);
		}
	};

	const hydrate = (): JapaneseSpeechPreferences => {
		const storage = getStorage();
		if (!storage) return { ...current };
		const loaded = loadJapaneseSpeechPreferences(storage);
		const changed = loaded.voice !== current.voice || loaded.rate !== current.rate;
		current = loaded;
		hydrated = true;
		if (changed) notify();
		return { ...current };
	};

	const get = (): JapaneseSpeechPreferences => {
		if (!hydrated) {
			const storage = getStorage();
			if (storage) {
				current = loadJapaneseSpeechPreferences(storage);
				hydrated = true;
			}
		}
		return { ...current };
	};

	const set = (next: Partial<JapaneseSpeechPreferences>): JapaneseSpeechPreferences => {
		const base = get();
		const updated: JapaneseSpeechPreferences = {
			voice: isJapaneseSpeechVoice(next.voice) ? next.voice : base.voice,
			rate: isJapaneseSpeechRate(next.rate) ? next.rate : base.rate
		};
		current = updated;
		hydrated = true;
		saveJapaneseSpeechPreferences(updated, getStorage());
		notify();
		return { ...current };
	};

	return {
		subscribe(run) {
			subscribers.add(run);
			run({ ...current });
			return () => {
				subscribers.delete(run);
			};
		},
		get,
		hydrate,
		set,
		setVoice(voice) {
			return set({ voice });
		},
		setRate(rate) {
			return set({ rate });
		},
		reset() {
			return set(DEFAULT_JAPANESE_SPEECH_PREFERENCES);
		}
	};
}

export const japaneseSpeechPreferences = createJapaneseSpeechPreferencesStore();
