import { describe, expect, it, vi } from 'vitest';
import { JapaneseSpeechCache, type JapaneseSpeechPreferences } from '$lib/japanese-speech';
import { KotobaPlayer } from './kotoba-player';
import type { KotobaVocabulary } from '$features/kotoba/domain/entities/kotoba.entity';

function createFakeAudioContext(options?: {
	state?: AudioContextState;
	rejectResumeWith?: Error;
	hangResume?: boolean;
}) {
	const sources: Array<{
		buffer: AudioBuffer | null;
		onended: (() => void) | null;
		connect: ReturnType<typeof vi.fn>;
		disconnect: ReturnType<typeof vi.fn>;
		start: ReturnType<typeof vi.fn>;
		stop: ReturnType<typeof vi.fn>;
	}> = [];

	const context = {
		state: options?.state ?? ('running' as AudioContextState),
		destination: {},
		resume: vi.fn(() => {
			if (options?.hangResume) return new Promise<void>(() => {});
			if (options?.rejectResumeWith) return Promise.reject(options.rejectResumeWith);
			return Promise.resolve();
		}),
		close: vi.fn(async () => {}),
		decodeAudioData: vi.fn(async (buf: ArrayBuffer) => ({
			duration: 0.4,
			byteLength: buf.byteLength
		})),
		createBufferSource: vi.fn(() => {
			const source = {
				buffer: null as AudioBuffer | null,
				onended: null as (() => void) | null,
				connect: vi.fn(),
				disconnect: vi.fn(),
				start: vi.fn(),
				stop: vi.fn()
			};
			sources.push(source);
			return source;
		})
	};

	return { context: context as unknown as AudioContext, raw: context, sources };
}

const word = (id: string, overrides: Partial<KotobaVocabulary> = {}): KotobaVocabulary => ({
	id,
	kanji: `学校-${id}`,
	hiragana: `がっこう-${id}`,
	furigana: [],
	romaji: 'gakkou',
	translation: 'sekolah',
	type: 'noun',
	example: { japanese: '', indonesian: '' },
	...overrides
});

describe('KotobaPlayer (Azure TTS)', () => {
	it('speaks hiragana (falling back to kanji when hiragana is empty) and caches by voice+rate+text', async () => {
		const fake = createFakeAudioContext();
		const cache = new JapaneseSpeechCache();
		let prefs: JapaneseSpeechPreferences = { voice: 'ja-JP-NanamiNeural', rate: 1.0 };
		const synthesize = vi.fn(async () => new ArrayBuffer(12));
		const words = new Map<string, KotobaVocabulary>([
			['w1', word('w1', { hiragana: ' がっこう ', kanji: '学校' })],
			['w2', word('w2', { hiragana: '   ', kanji: ' 先生 ' })]
		]);
		const changed = vi.fn();

		const player = new KotobaPlayer(changed, (id) => words.get(id), {
			synthesize,
			cache,
			getPreferences: () => prefs,
			createContext: () => fake.context
		});

		const playing = player.play(['w1', 'w2'], true);
		await vi.waitFor(() => expect(fake.sources).toHaveLength(1));
		expect(synthesize).toHaveBeenCalledWith(
			'がっこう',
			{ voice: 'ja-JP-NanamiNeural', rate: 1.0 },
			expect.any(AbortSignal)
		);
		// While w1 plays, w2 should already be prefetched using kanji fallback.
		await vi.waitFor(() => expect(synthesize).toHaveBeenCalledTimes(2));
		expect(synthesize).toHaveBeenLastCalledWith(
			'先生',
			{ voice: 'ja-JP-NanamiNeural', rate: 1.0 },
			expect.any(AbortSignal)
		);

		fake.sources[0].onended?.();
		await vi.waitFor(() => expect(fake.sources).toHaveLength(2));
		fake.sources[1].onended?.();
		await playing;

		expect(changed).toHaveBeenLastCalledWith({
			playingId: null,
			loadingId: null,
			playingAll: false,
			message: ''
		});

		// Replaying w1 with same preferences uses LRU cache without calling Azure again.
		const replay = player.play(['w1']);
		await vi.waitFor(() => expect(fake.sources).toHaveLength(3));
		fake.sources[2].onended?.();
		await replay;
		expect(synthesize).toHaveBeenCalledTimes(2);

		// Switching voice or speed synthesizes separately.
		prefs = { voice: 'ja-JP-KeitaNeural', rate: 0.8 };
		const replayKeita = player.play(['w1']);
		await vi.waitFor(() => expect(fake.sources).toHaveLength(4));
		fake.sources[3].onended?.();
		await replayKeita;
		expect(synthesize).toHaveBeenCalledTimes(3);
		expect(synthesize).toHaveBeenLastCalledWith(
			'がっこう',
			{ voice: 'ja-JP-KeitaNeural', rate: 0.8 },
			expect.any(AbortSignal)
		);
	});

	it('stops playback and prevents a cancelled queue from starting another word', async () => {
		const fake = createFakeAudioContext();
		const synthesize = vi.fn(async () => new ArrayBuffer(12));
		const player = new KotobaPlayer(vi.fn(), (id) => word(id), {
			synthesize,
			cache: new JapaneseSpeechCache(),
			getPreferences: () => ({ voice: 'ja-JP-NanamiNeural', rate: 1.0 }),
			createContext: () => fake.context
		});

		const playing = player.play(['one', 'two'], true);
		await vi.waitFor(() => expect(fake.sources).toHaveLength(1));
		player.stop();
		await playing;

		expect(fake.sources[0].stop).toHaveBeenCalled();
		expect(fake.sources).toHaveLength(1);
	});

	it('playSequence calls onStep, prefetches next word, waits delay, and completes', async () => {
		const fake = createFakeAudioContext();
		const synthesize = vi.fn(async () => new ArrayBuffer(12));
		const steps: string[] = [];
		const changed = vi.fn();
		const player = new KotobaPlayer(changed, (id) => word(id), {
			synthesize,
			cache: new JapaneseSpeechCache(),
			getPreferences: () => ({ voice: 'ja-JP-NanamiNeural', rate: 1.0 }),
			createContext: () => fake.context
		});

		const seqPromise = player.playSequence(['w1', 'w2'], {
			delayMs: 20,
			onStep: (id) => steps.push(id)
		});

		await vi.waitFor(() => expect(fake.sources).toHaveLength(1));
		expect(steps).toEqual(['w1']);
		// Prefetch for w2 should have started while w1 is playing.
		await vi.waitFor(() => expect(synthesize).toHaveBeenCalledTimes(2));

		fake.sources[0].onended?.();
		await vi.waitFor(() => expect(fake.sources).toHaveLength(2));
		expect(steps).toEqual(['w1', 'w2']);
		fake.sources[1].onended?.();

		const result = await seqPromise;
		expect(result).toBe('completed');
		expect(synthesize).toHaveBeenCalledTimes(2);
		expect(changed).toHaveBeenLastCalledWith({
			playingId: null,
			loadingId: null,
			playingAll: false,
			message: ''
		});
	});

	it('playSequence returns blocked without error when autoplay AudioContext resume is blocked or hangs', async () => {
		const error = new Error('Autoplay blocked');
		error.name = 'NotAllowedError';
		const blockedFake = createFakeAudioContext({ rejectResumeWith: error });
		const synthesize = vi.fn(async () => new ArrayBuffer(12));
		const changed = vi.fn();

		const player = new KotobaPlayer(changed, (id) => word(id), {
			synthesize,
			cache: new JapaneseSpeechCache(),
			getPreferences: () => ({ voice: 'ja-JP-NanamiNeural', rate: 1.0 }),
			createContext: () => blockedFake.context
		});

		const result = await player.playSequence(['w1'], { delayMs: 10, autoplay: true });
		expect(result).toBe('blocked');
		expect(synthesize).not.toHaveBeenCalled();
		expect(changed).toHaveBeenLastCalledWith({
			playingId: null,
			loadingId: null,
			playingAll: false,
			message: ''
		});

		// Suspended AudioContext whose resume() hangs on autoplay mount should also resolve cleanly to blocked.
		const hungFake = createFakeAudioContext({ state: 'suspended', hangResume: true });
		const playerHung = new KotobaPlayer(changed, (id) => word(id), {
			synthesize,
			cache: new JapaneseSpeechCache(),
			getPreferences: () => ({ voice: 'ja-JP-NanamiNeural', rate: 1.0 }),
			createContext: () => hungFake.context,
			autoplayResumeTimeoutMs: 25
		});

		const hungResult = await playerHung.playSequence(['w1'], { delayMs: 10, autoplay: true });
		expect(hungResult).toBe('blocked');
		expect(synthesize).not.toHaveBeenCalled();
	});

	it('surfaces Azure TTS failure message cleanly without speechSynthesis fallback', async () => {
		const fake = createFakeAudioContext();
		const changed = vi.fn();
		const player = new KotobaPlayer(changed, (id) => word(id), {
			synthesize: vi.fn(async () => {
				throw new Error('Layanan suara sedang tidak tersedia. Silakan coba lagi nanti.');
			}),
			cache: new JapaneseSpeechCache(),
			getPreferences: () => ({ voice: 'ja-JP-NanamiNeural', rate: 1.0 }),
			createContext: () => fake.context
		});

		const result = await player.playSequence(['w1'], { delayMs: 10 });
		expect(result).toBe('failed');
		expect(changed).toHaveBeenLastCalledWith({
			playingId: null,
			loadingId: null,
			playingAll: false,
			message: 'Layanan suara sedang tidak tersedia. Silakan coba lagi nanti.'
		});
	});
});
