import type { JapaneseSpeechPreferences } from './preferences';
import { buildJapaneseSpeechSsml } from './ssml';
import { getJapaneseSpeechToken, type JapaneseSpeechToken } from './token';

export type SynthesizeJapaneseSpeech = (
	text: string,
	options: JapaneseSpeechPreferences,
	signal: AbortSignal
) => Promise<ArrayBuffer>;

export type FetchJapaneseSpeechToken = (signal: AbortSignal) => Promise<JapaneseSpeechToken>;

const TOKEN_EXPIRY_BUFFER_MS = 5_000;
const SYNTHESIS_TIMEOUT_MS = 45_000;

export class AzureJapaneseSpeech {
	private token?: JapaneseSpeechToken;
	private tokenPromise?: Promise<JapaneseSpeechToken>;

	constructor(private readonly fetchToken: FetchJapaneseSpeechToken = getJapaneseSpeechToken) {}

	private async credentials(signal: AbortSignal): Promise<JapaneseSpeechToken> {
		if (this.token && Date.parse(this.token.expires_at) > Date.now() + TOKEN_EXPIRY_BUFFER_MS) {
			return this.token;
		}
		if (!this.tokenPromise) {
			const promise = this.fetchToken(signal)
				.then((token) => {
					signal.throwIfAborted();
					if (Date.parse(token.expires_at) <= Date.now()) {
						throw new Error('Token suara kedaluwarsa. Silakan coba lagi.');
					}
					this.token = token;
					return token;
				})
				.finally(() => {
					if (this.tokenPromise === promise) this.tokenPromise = undefined;
				});
			this.tokenPromise = promise;
			// A new playback must not reuse a token request cancelled by the previous playback.
			signal.addEventListener(
				'abort',
				() => {
					if (this.tokenPromise === promise) this.tokenPromise = undefined;
				},
				{ once: true }
			);
		}
		return this.tokenPromise;
	}

	synthesize: SynthesizeJapaneseSpeech = async (text, options, signal) => {
		const trimmed = text.trim();
		if (!trimmed) {
			throw new Error('Tidak ada teks untuk dilafalkan.');
		}

		const [sdk, token] = await Promise.all([
			import('microsoft-cognitiveservices-speech-sdk'),
			this.credentials(signal)
		]);
		signal.throwIfAborted();

		const config = sdk.SpeechConfig.fromAuthorizationToken(token.token, token.region);
		config.speechSynthesisVoiceName = options.voice;
		config.speechSynthesisOutputFormat = sdk.SpeechSynthesisOutputFormat.Riff24Khz16BitMonoPcm;
		const synthesizer = new sdk.SpeechSynthesizer(config, null);
		const ssml = buildJapaneseSpeechSsml(trimmed, options.voice, options.rate);

		return new Promise<ArrayBuffer>((resolve, reject) => {
			let settled = false;
			const finish = (error?: Error, audio?: ArrayBuffer) => {
				if (settled) return;
				settled = true;
				clearTimeout(timeout);
				signal.removeEventListener('abort', abort);
				synthesizer.close();
				if (error) reject(error);
				else resolve(audio!);
			};
			const abort = () => finish(new DOMException('Pemutaran suara dibatalkan.', 'AbortError'));
			const timeout = setTimeout(
				() => finish(new Error('Layanan suara terlalu lama merespons. Silakan coba lagi.')),
				SYNTHESIS_TIMEOUT_MS
			);
			signal.addEventListener('abort', abort, { once: true });

			try {
				synthesizer.speakSsmlAsync(
					ssml,
					(result) => {
						if (
							result.reason === sdk.ResultReason.SynthesizingAudioCompleted &&
							result.audioData.byteLength
						) {
							finish(undefined, result.audioData);
						} else {
							this.token = undefined;
							finish(new Error('Suara gagal dibuat. Silakan coba lagi.'));
						}
					},
					() => {
						this.token = undefined;
						finish(new Error('Gagal terhubung ke layanan suara. Silakan coba lagi.'));
					}
				);
			} catch {
				finish(new Error('Gagal menyiapkan pelafalan. Silakan coba lagi.'));
			}
		});
	};
}
