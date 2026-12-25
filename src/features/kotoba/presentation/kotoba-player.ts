import type { KotobaVocabulary } from '$features/kotoba/domain/entities/kotoba.entity';
import {
	awaitAudioContextResume,
	buildJapaneseSpeechCacheKey,
	createDefaultAudioContext,
	isAbortError,
	japaneseSpeechPreferences,
	playAudioBuffer,
	resolveJapaneseSpeechText,
	sharedJapaneseSpeech,
	sharedJapaneseSpeechCache,
	startAudioContextResume,
	type JapaneseSpeechCache,
	type JapaneseSpeechPreferences,
	type SynthesizeJapaneseSpeech
} from '$lib/japanese-speech';
import { claimLessonMedia } from '$lib/lesson-media';

export type PlaybackState = {
	playingId: string | null;
	loadingId: string | null;
	playingAll: boolean;
	message: string;
};

export type PlayResult = 'ok' | 'blocked' | 'error';
export type SequenceResult = 'completed' | 'cancelled' | 'blocked' | 'failed';

export interface KotobaPlayerOptions {
	synthesize?: SynthesizeJapaneseSpeech;
	cache?: JapaneseSpeechCache;
	getPreferences?: () => JapaneseSpeechPreferences;
	createContext?: () => AudioContext;
	autoplayResumeTimeoutMs?: number;
}

type ResolvedWordAudio = {
	word: KotobaVocabulary;
	audio: ArrayBuffer;
};

type PrefetchedEntry = {
	id: string;
	voice: JapaneseSpeechPreferences['voice'];
	rate: JapaneseSpeechPreferences['rate'];
	promise: Promise<ResolvedWordAudio | null>;
};

export class KotobaPlayer {
	private version = 0;
	private context?: AudioContext;
	private abort?: AbortController;
	private source?: AudioBufferSourceNode;
	private release?: () => void;

	private readonly synthesize: SynthesizeJapaneseSpeech;
	private readonly cache: JapaneseSpeechCache;
	private readonly getPreferences: () => JapaneseSpeechPreferences;
	private readonly createContext: () => AudioContext;
	private readonly autoplayResumeTimeoutMs: number;

	constructor(
		private readonly changed: (state: PlaybackState) => void,
		private readonly resolveWord: (
			id: string
		) => Promise<KotobaVocabulary | undefined> | KotobaVocabulary | undefined,
		options: KotobaPlayerOptions = {}
	) {
		this.synthesize = options.synthesize ?? sharedJapaneseSpeech.synthesize;
		this.cache = options.cache ?? sharedJapaneseSpeechCache;
		this.getPreferences = options.getPreferences ?? (() => japaneseSpeechPreferences.get());
		this.createContext = options.createContext ?? createDefaultAudioContext;
		this.autoplayResumeTimeoutMs = options.autoplayResumeTimeoutMs ?? 300;
	}

	stop = (): void => {
		this.version++;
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
				// Ignore disconnect errors.
			}
			this.source = undefined;
		}
		this.release?.();
		this.release = undefined;
		this.changed({ playingId: null, loadingId: null, playingAll: false, message: '' });
	};

	destroy(): void {
		this.stop();
		void this.context?.close().catch(() => {});
		this.context = undefined;
	}

	private async loadWordAudio(
		id: string,
		prefs: JapaneseSpeechPreferences,
		signal: AbortSignal
	): Promise<ResolvedWordAudio | null> {
		const word = await this.resolveWord(id);
		signal.throwIfAborted();
		if (!word) return null;

		const text = resolveJapaneseSpeechText(word);
		if (!text) {
			throw new Error('Kosakata ini belum memiliki teks untuk dilafalkan.');
		}

		const cacheKey = buildJapaneseSpeechCacheKey(text, prefs.voice, prefs.rate);
		let audio = this.cache.get(cacheKey);
		if (!audio) {
			audio = await this.synthesize(text, prefs, signal);
			signal.throwIfAborted();
			this.cache.set(cacheKey, audio);
		}

		return { word, audio };
	}

	private startPrefetch(
		id: string | undefined,
		prefs: JapaneseSpeechPreferences,
		signal: AbortSignal
	): PrefetchedEntry | undefined {
		if (!id) return undefined;
		const promise = this.loadWordAudio(id, prefs, signal);
		// Keep a failed prefetch until its turn without an unhandled rejection.
		void promise.catch(() => {});
		return { id, voice: prefs.voice, rate: prefs.rate, promise };
	}

	private delay(ms: number, signal: AbortSignal): Promise<boolean> {
		return new Promise((resolve) => {
			if (signal.aborted) {
				resolve(false);
				return;
			}
			let settled = false;
			const finish = (ok: boolean) => {
				if (settled) return;
				settled = true;
				clearTimeout(timer);
				signal.removeEventListener('abort', onAbort);
				resolve(ok);
			};
			const onAbort = () => finish(false);
			const timer = setTimeout(() => finish(true), ms);
			signal.addEventListener('abort', onAbort, { once: true });
		});
	}

	async play(ids: string[], all = false): Promise<void> {
		this.stop();
		if (ids.length === 0) return;

		const version = this.version;
		const abort = new AbortController();
		this.abort = abort;
		const { signal } = abort;
		this.release = claimLessonMedia(this.stop);

		try {
			// Resume on the original click stack before awaiting synthesis/network (iOS Safari).
			this.context ??= this.createContext();
			const resumeHandle = startAudioContextResume(this.context);

			let prefetched: PrefetchedEntry | undefined;

			for (let i = 0; i < ids.length; i++) {
				signal.throwIfAborted();
				const id = ids[i];
				const prefs = this.getPreferences();

				this.changed({ playingId: null, loadingId: id, playingAll: all, message: '' });

				const resolved =
					prefetched &&
					prefetched.id === id &&
					prefetched.voice === prefs.voice &&
					prefetched.rate === prefs.rate
						? await prefetched.promise
						: await this.loadWordAudio(id, prefs, signal);

				if (version !== this.version || signal.aborted) return;
				if (!resolved) {
					prefetched = undefined;
					continue;
				}

				const resumeStatus = await awaitAudioContextResume(this.context, resumeHandle, signal);
				if (version !== this.version || signal.aborted) return;
				if (resumeStatus === 'blocked') {
					throw new Error(
						'Pemutaran otomatis diblokir oleh browser. Klik tombol dengarkan untuk memutar.'
					);
				}

				prefetched = this.startPrefetch(ids[i + 1], prefs, signal);

				const buffer = await this.context.decodeAudioData(resolved.audio.slice(0));
				if (version !== this.version || signal.aborted) return;

				await playAudioBuffer(
					this.context,
					buffer,
					signal,
					(source) => {
						this.source = source;
					},
					() => {
						if (version === this.version) {
							this.changed({
								playingId: resolved.word.id,
								loadingId: null,
								playingAll: all,
								message: ''
							});
						}
					}
				);

				if (version !== this.version || signal.aborted) return;
			}

			if (version === this.version) this.stop();
		} catch (cause) {
			if (version !== this.version || signal.aborted || isAbortError(cause)) return;
			this.stop();
			this.changed({
				playingId: null,
				loadingId: null,
				playingAll: false,
				message:
					cause instanceof Error && cause.message
						? cause.message
						: 'Pelafalan belum dapat diputar. Silakan coba lagi.'
			});
		}
	}

	async playSequence(
		ids: string[],
		options?: {
			delayMs?: number;
			onStep?: (id: string) => void;
			autoplay?: boolean;
		}
	): Promise<SequenceResult> {
		this.stop();
		if (ids.length === 0) return 'completed';

		const version = this.version;
		const delayMs = options?.delayMs ?? 750;
		const autoplay = options?.autoplay ?? false;
		const abort = new AbortController();
		this.abort = abort;
		const { signal } = abort;
		this.release = claimLessonMedia(this.stop);

		try {
			// Resume on the original caller stack (click gesture on iOS Safari).
			this.context ??= this.createContext();
			const resumeHandle = startAudioContextResume(this.context);

			if (autoplay) {
				const resumeStatus = await awaitAudioContextResume(this.context, resumeHandle, signal, {
					autoplay: true,
					timeoutMs: this.autoplayResumeTimeoutMs
				});
				if (version !== this.version || signal.aborted) return 'cancelled';
				if (resumeStatus === 'blocked') {
					this.stop();
					return 'blocked';
				}
			}

			let prefetched: PrefetchedEntry | undefined;

			for (let i = 0; i < ids.length; i++) {
				signal.throwIfAborted();
				const id = ids[i];
				options?.onStep?.(id);
				const prefs = this.getPreferences();

				this.changed({ playingId: null, loadingId: id, playingAll: true, message: '' });

				const resolved =
					prefetched &&
					prefetched.id === id &&
					prefetched.voice === prefs.voice &&
					prefetched.rate === prefs.rate
						? await prefetched.promise
						: await this.loadWordAudio(id, prefs, signal);

				if (version !== this.version || signal.aborted) return 'cancelled';
				if (!resolved) {
					prefetched = undefined;
					continue;
				}

				if (!autoplay) {
					const resumeStatus = await awaitAudioContextResume(this.context, resumeHandle, signal);
					if (version !== this.version || signal.aborted) return 'cancelled';
					if (resumeStatus === 'blocked') {
						this.stop();
						return 'blocked';
					}
				}

				prefetched = this.startPrefetch(ids[i + 1], prefs, signal);

				const buffer = await this.context.decodeAudioData(resolved.audio.slice(0));
				if (version !== this.version || signal.aborted) return 'cancelled';

				await playAudioBuffer(
					this.context,
					buffer,
					signal,
					(source) => {
						this.source = source;
					},
					() => {
						if (version === this.version) {
							this.changed({
								playingId: resolved.word.id,
								loadingId: null,
								playingAll: true,
								message: ''
							});
						}
					}
				);

				if (version !== this.version || signal.aborted) return 'cancelled';

				if (i < ids.length - 1 && delayMs > 0) {
					const ok = await this.delay(delayMs, signal);
					if (!ok || version !== this.version) return 'cancelled';
				}
			}

			if (version === this.version) {
				this.stop();
				return 'completed';
			}
			return 'cancelled';
		} catch (cause) {
			if (version !== this.version || signal.aborted || isAbortError(cause)) return 'cancelled';
			this.stop();
			this.changed({
				playingId: null,
				loadingId: null,
				playingAll: false,
				message:
					cause instanceof Error && cause.message
						? cause.message
						: 'Pelafalan belum dapat diputar. Silakan coba lagi.'
			});
			return 'failed';
		}
	}
}
