import { claimLessonMedia } from '$lib/lesson-media';
import { AzureJapaneseSpeech, type SynthesizeJapaneseSpeech } from './azure';
import { JapaneseSpeechCache } from './cache';
import { japaneseSpeechPreferences, type JapaneseSpeechPreferences } from './preferences';
import { buildJapaneseSpeechCacheKey } from './ssml';
import { getJapaneseSpeechToken } from './token';

export const sharedJapaneseSpeech = new AzureJapaneseSpeech(getJapaneseSpeechToken);
export const sharedJapaneseSpeechCache = new JapaneseSpeechCache();

export type JapaneseSpeechPlaybackState = 'idle' | 'loading' | 'playing';
export type JapaneseSpeechPlayOutcome = 'ok' | 'blocked' | 'cancelled' | 'error';

export type AudioResumeHandle = Promise<{ ok: true } | { ok: false; error: unknown }>;

export function isAutoplayBlockedError(error: unknown): boolean {
	if (!error || typeof error !== 'object') return false;
	const name = (error as { name?: unknown }).name;
	return name === 'NotAllowedError';
}

export function isAbortError(error: unknown): boolean {
	if (!error || typeof error !== 'object') return false;
	return (error as { name?: unknown }).name === 'AbortError';
}

export function createDefaultAudioContext(): AudioContext {
	if (typeof AudioContext === 'undefined') {
		throw new Error('Browser ini tidak mendukung pemutaran audio.');
	}
	return new AudioContext();
}

/**
 * Initiates AudioContext.resume() synchronously on the caller's stack (important for iOS Safari)
 * and wraps any rejection so an early abort never produces an unhandled rejection.
 */
export function startAudioContextResume(context: AudioContext): AudioResumeHandle {
	try {
		return Promise.resolve(context.resume()).then(
			() => ({ ok: true as const }),
			(error: unknown) => ({ ok: false as const, error })
		);
	} catch (error) {
		return Promise.resolve({ ok: false as const, error });
	}
}

export async function awaitAudioContextResume(
	context: AudioContext,
	handle: AudioResumeHandle,
	signal: AbortSignal,
	options?: { autoplay?: boolean; timeoutMs?: number }
): Promise<'ok' | 'blocked'> {
	const autoplay = options?.autoplay ?? false;
	const timeoutMs = options?.timeoutMs ?? 300;

	const outcome = await new Promise<
		| { type: 'settled'; result: Awaited<AudioResumeHandle> }
		| { type: 'timeout' }
		| { type: 'abort' }
	>((resolve) => {
		let done = false;
		let timer: ReturnType<typeof setTimeout> | undefined;

		const finish = (
			value:
				| { type: 'settled'; result: Awaited<AudioResumeHandle> }
				| { type: 'timeout' }
				| { type: 'abort' }
		) => {
			if (done) return;
			done = true;
			if (timer !== undefined) clearTimeout(timer);
			signal.removeEventListener('abort', onAbort);
			resolve(value);
		};

		const onAbort = () => finish({ type: 'abort' });
		if (signal.aborted) {
			finish({ type: 'abort' });
			return;
		}
		signal.addEventListener('abort', onAbort, { once: true });

		if (autoplay && timeoutMs > 0) {
			timer = setTimeout(() => finish({ type: 'timeout' }), timeoutMs);
		}

		void handle.then((result) => finish({ type: 'settled', result }));
	});

	if (outcome.type === 'abort') {
		signal.throwIfAborted();
		throw new DOMException('Pemutaran suara dibatalkan.', 'AbortError');
	}

	if (outcome.type === 'timeout') {
		return context.state === 'running' ? 'ok' : 'blocked';
	}

	if (!outcome.result.ok) {
		if (isAutoplayBlockedError(outcome.result.error)) return 'blocked';
		throw outcome.result.error;
	}

	if (context.state === 'suspended') {
		return 'blocked';
	}

	return 'ok';
}

export function playAudioBuffer(
	context: AudioContext,
	buffer: AudioBuffer,
	signal: AbortSignal,
	onSourceCreated?: (source: AudioBufferSourceNode) => void,
	onStarted?: () => void
): Promise<void> {
	const source = context.createBufferSource();
	source.buffer = buffer;
	source.connect(context.destination);
	onSourceCreated?.(source);

	return new Promise<void>((resolve, reject) => {
		let settled = false;
		const cleanup = () => {
			signal.removeEventListener('abort', onAbort);
			source.onended = null;
			try {
				source.disconnect();
			} catch {
				// Ignore disconnect errors if already disconnected.
			}
		};
		const onAbort = () => {
			if (settled) return;
			settled = true;
			try {
				source.stop();
			} catch {
				// Ignore stop errors if source has not started or already stopped.
			}
			cleanup();
			reject(new DOMException('Pemutaran suara dibatalkan.', 'AbortError'));
		};

		if (signal.aborted) {
			onAbort();
			return;
		}

		signal.addEventListener('abort', onAbort, { once: true });
		source.onended = () => {
			if (settled) return;
			settled = true;
			cleanup();
			resolve();
		};

		try {
			source.start();
			onStarted?.();
		} catch (error) {
			if (settled) return;
			settled = true;
			cleanup();
			reject(error);
		}
	});
}

export interface JapaneseSpeechPlayerOptions {
	onStateChange?: (state: JapaneseSpeechPlaybackState) => void;
	onError?: (message: string) => void;
	synthesize?: SynthesizeJapaneseSpeech;
	cache?: JapaneseSpeechCache;
	getPreferences?: () => JapaneseSpeechPreferences;
	createContext?: () => AudioContext;
}

export class JapaneseSpeechPlayer {
	private context?: AudioContext;
	private abort?: AbortController;
	private source?: AudioBufferSourceNode;
	private generation = 0;
	private release?: () => void;

	private readonly synthesize: SynthesizeJapaneseSpeech;
	private readonly cache: JapaneseSpeechCache;
	private readonly getPreferences: () => JapaneseSpeechPreferences;
	private readonly createContext: () => AudioContext;
	private readonly onStateChange?: (state: JapaneseSpeechPlaybackState) => void;
	private readonly onError?: (message: string) => void;

	constructor(options: JapaneseSpeechPlayerOptions = {}) {
		this.synthesize = options.synthesize ?? sharedJapaneseSpeech.synthesize;
		this.cache = options.cache ?? sharedJapaneseSpeechCache;
		this.getPreferences = options.getPreferences ?? (() => japaneseSpeechPreferences.get());
		this.createContext = options.createContext ?? createDefaultAudioContext;
		this.onStateChange = options.onStateChange;
		this.onError = options.onError;
	}

	stop = (): void => {
		this.generation++;
		this.abort?.abort();
		this.abort = undefined;
		if (this.source) {
			this.source.onended = null;
			try {
				this.source.stop();
			} catch {
				// Ignore if already stopped.
			}
			try {
				this.source.disconnect();
			} catch {
				// Ignore disconnect error.
			}
			this.source = undefined;
		}
		this.onStateChange?.('idle');
		this.release?.();
		this.release = undefined;
	};

	async play(
		text: string,
		overridePreferences?: JapaneseSpeechPreferences
	): Promise<JapaneseSpeechPlayOutcome> {
		const trimmed = text.trim();
		if (!trimmed) {
			this.onError?.('Tidak ada teks untuk dilafalkan.');
			return 'error';
		}

		this.stop();
		const generation = this.generation;
		const abort = new AbortController();
		this.abort = abort;
		const { signal } = abort;
		this.release = claimLessonMedia(this.stop);
		this.onStateChange?.('loading');

		try {
			// Resume synchronously on the click stack before any network/SDK awaits (iOS Safari).
			this.context ??= this.createContext();
			const resumeHandle = startAudioContextResume(this.context);

			const prefs = overridePreferences ?? this.getPreferences();
			const cacheKey = buildJapaneseSpeechCacheKey(trimmed, prefs.voice, prefs.rate);
			let audio = this.cache.get(cacheKey);
			if (!audio) {
				audio = await this.synthesize(trimmed, prefs, signal);
				signal.throwIfAborted();
				this.cache.set(cacheKey, audio);
			}

			const resumeStatus = await awaitAudioContextResume(this.context, resumeHandle, signal);
			signal.throwIfAborted();
			if (resumeStatus === 'blocked') {
				if (generation === this.generation) this.stop();
				return 'blocked';
			}

			const buffer = await this.context.decodeAudioData(audio.slice(0));
			signal.throwIfAborted();

			await playAudioBuffer(
				this.context,
				buffer,
				signal,
				(source) => {
					this.source = source;
				},
				() => {
					this.onStateChange?.('playing');
				}
			);

			if (generation === this.generation) {
				this.stop();
				return 'ok';
			}
			return 'cancelled';
		} catch (error) {
			if (generation !== this.generation || signal.aborted || isAbortError(error)) {
				return 'cancelled';
			}
			this.stop();
			this.onError?.(
				error instanceof Error && error.message
					? error.message
					: 'Pelafalan suara gagal diputar. Silakan coba lagi.'
			);
			return 'error';
		}
	}

	destroy(): void {
		this.stop();
		void this.context?.close().catch(() => {});
		this.context = undefined;
	}
}
