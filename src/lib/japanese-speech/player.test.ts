import { describe, expect, it, vi } from 'vitest';
import { JapaneseSpeechCache } from './cache';
import { JapaneseSpeechPlayer } from './player';
import type { JapaneseSpeechPreferences } from './preferences';

function createFakeAudioContext(options?: { state?: AudioContextState; rejectResumeWith?: Error }) {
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
		resume: vi.fn(async () => {
			if (options?.rejectResumeWith) throw options.rejectResumeWith;
		}),
		close: vi.fn(async () => {}),
		decodeAudioData: vi.fn(async (buf: ArrayBuffer) => ({
			duration: 0.5,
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

describe('JapaneseSpeechPlayer', () => {
	it('caches synthesized audio separately by voice, rate, and text', async () => {
		let prefs: JapaneseSpeechPreferences = { voice: 'ja-JP-NanamiNeural', rate: 1.0 };
		const cache = new JapaneseSpeechCache();
		const synthesize = vi.fn(async () => new ArrayBuffer(16));
		const fake = createFakeAudioContext();
		const states: string[] = [];

		const player = new JapaneseSpeechPlayer({
			synthesize,
			cache,
			getPreferences: () => prefs,
			createContext: () => fake.context,
			onStateChange: (state) => states.push(state)
		});

		// First playback synthesizes and caches.
		const p1 = player.play('がっこう');
		await vi.waitFor(() => expect(fake.sources).toHaveLength(1));
		fake.sources[0].onended?.();
		expect(await p1).toBe('ok');
		expect(synthesize).toHaveBeenCalledTimes(1);
		expect(states).toContain('loading');
		expect(states).toContain('playing');
		expect(states[states.length - 1]).toBe('idle');

		// Second playback with same prefs hits cache.
		const p2 = player.play('がっこう');
		await vi.waitFor(() => expect(fake.sources).toHaveLength(2));
		fake.sources[1].onended?.();
		expect(await p2).toBe('ok');
		expect(synthesize).toHaveBeenCalledTimes(1);

		// Changing rate synthesizes separately.
		prefs = { voice: 'ja-JP-NanamiNeural', rate: 0.8 };
		const p3 = player.play('がっこう');
		await vi.waitFor(() => expect(fake.sources).toHaveLength(3));
		fake.sources[2].onended?.();
		expect(await p3).toBe('ok');
		expect(synthesize).toHaveBeenCalledTimes(2);

		// Changing voice synthesizes separately.
		prefs = { voice: 'ja-JP-KeitaNeural', rate: 0.8 };
		const p4 = player.play('がっこう');
		await vi.waitFor(() => expect(fake.sources).toHaveLength(4));
		fake.sources[3].onended?.();
		expect(await p4).toBe('ok');
		expect(synthesize).toHaveBeenCalledTimes(3);
	});

	it('surfaces Azure errors via onError without falling back to speechSynthesis', async () => {
		const fake = createFakeAudioContext();
		const onError = vi.fn();
		const player = new JapaneseSpeechPlayer({
			synthesize: vi.fn(async () => {
				throw new Error('Layanan suara sedang tidak tersedia. Silakan coba lagi nanti.');
			}),
			cache: new JapaneseSpeechCache(),
			getPreferences: () => ({ voice: 'ja-JP-NanamiNeural', rate: 1.0 }),
			createContext: () => fake.context,
			onError
		});

		const outcome = await player.play('がっこう');
		expect(outcome).toBe('error');
		expect(onError).toHaveBeenCalledWith(
			'Layanan suara sedang tidak tersedia. Silakan coba lagi nanti.'
		);
		expect(fake.sources).toHaveLength(0);
	});

	it('returns blocked when AudioContext.resume rejects with NotAllowedError', async () => {
		const error = new Error('Autoplay blocked');
		error.name = 'NotAllowedError';
		const fake = createFakeAudioContext({ rejectResumeWith: error });
		const onError = vi.fn();
		const player = new JapaneseSpeechPlayer({
			synthesize: vi.fn(async () => new ArrayBuffer(8)),
			cache: new JapaneseSpeechCache(),
			getPreferences: () => ({ voice: 'ja-JP-NanamiNeural', rate: 1.0 }),
			createContext: () => fake.context,
			onError
		});

		const outcome = await player.play('がっこう');
		expect(outcome).toBe('blocked');
		expect(onError).not.toHaveBeenCalled();
	});
});
