import type { LessonSpeechToken } from '$features/course/data/sources/lesson-speech.source';
import { voices } from './text';

const JAPANESE_SPEECH_RATE = 0.85;
const XML_ESCAPES: Record<string, string> = {
	'&': '&amp;',
	'<': '&lt;',
	'>': '&gt;',
	'"': '&quot;',
	"'": '&apos;'
};
// eslint-disable-next-line no-control-regex
const INVALID_XML_CONTROL_RE = /[\u0000-\u0008\u000B\u000C\u000E-\u001F\uFFFE\uFFFF]/;

function rateToSsmlProsody(rate: number): string {
	const percent = Math.round((rate - 1) * 100);
	if (percent === 0) return '0%';
	return `${percent > 0 ? '+' : ''}${percent}%`;
}

function buildJapaneseProsodySsml(text: string, voice: string, rate: number) {
	const prefix = `<speak version="1.0" xmlns="http://www.w3.org/2001/10/synthesis" xml:lang="ja-JP"><voice name="${voice}"><prosody rate="${rateToSsmlProsody(rate)}">`;
	const suffix = '</prosody></voice></speak>';
	let body = '';
	const toPlainOffset: number[] = [];
	for (let i = 0; i < text.length; i++) {
		const ch = text[i];
		if (INVALID_XML_CONTROL_RE.test(ch)) continue;
		const encoded = XML_ESCAPES[ch] ?? ch;
		for (let j = 0; j < encoded.length; j++) toPlainOffset.push(i);
		body += encoded;
	}
	toPlainOffset.push(text.length);
	return {
		ssml: `${prefix}${body}${suffix}`,
		bodyStart: prefix.length,
		bodyEnd: prefix.length + body.length,
		toPlainOffset
	};
}

export interface WordBoundary {
	start: number;
	duration: number;
	offset: number;
	length: number;
}

export interface SynthesizedSpeech {
	audio: ArrayBuffer;
	words: WordBoundary[];
}

export type Synthesize = (
	text: string,
	voice: string,
	signal: AbortSignal
) => Promise<SynthesizedSpeech>;
type FetchToken = (signal: AbortSignal) => Promise<LessonSpeechToken>;

export class AzureLessonSpeech {
	private token?: LessonSpeechToken;
	private tokenPromise?: Promise<LessonSpeechToken>;
	constructor(private readonly fetchToken: FetchToken) {}

	private async credentials(signal: AbortSignal) {
		if (this.token && Date.parse(this.token.expires_at) > Date.now() + 5000) return this.token;
		if (!this.tokenPromise) {
			const promise = this.fetchToken(signal)
				.then((token) => {
					signal.throwIfAborted();
					if (Date.parse(token.expires_at) <= Date.now())
						throw new Error('Token suara kedaluwarsa. Silakan coba lagi.');
					this.token = token;
					return token;
				})
				.finally(() => {
					if (this.tokenPromise === promise) this.tokenPromise = undefined;
				});
			this.tokenPromise = promise;
			// A new playback must not reuse a request cancelled by the previous playback.
			signal.addEventListener(
				'abort',
				() => {
					if (this.tokenPromise === promise) this.tokenPromise = undefined;
				},
				{ once: true }
			);
		}
		return this.tokenPromise!;
	}

	synthesize: Synthesize = async (text, voice, signal) => {
		const [sdk, token] = await Promise.all([
			import('microsoft-cognitiveservices-speech-sdk'),
			this.credentials(signal)
		]);
		signal.throwIfAborted();
		const config = sdk.SpeechConfig.fromAuthorizationToken(token.token, token.region);
		config.speechSynthesisVoiceName = voice;
		config.speechSynthesisOutputFormat = sdk.SpeechSynthesisOutputFormat.Riff24Khz16BitMonoPcm;
		config.setProperty(sdk.PropertyId.SpeechServiceResponse_RequestWordBoundary, 'true');
		const synthesizer = new sdk.SpeechSynthesizer(config, null);
		const ssmlPlan =
			voice === voices.ja ? buildJapaneseProsodySsml(text, voice, JAPANESE_SPEECH_RATE) : null;
		let fallbackSearchOffset = 0;
		return new Promise<SynthesizedSpeech>((resolve, reject) => {
			let settled = false;
			const words: WordBoundary[] = [];
			const finish = (error?: Error, audio?: ArrayBuffer) => {
				if (settled) return;
				settled = true;
				clearTimeout(timeout);
				signal.removeEventListener('abort', abort);
				synthesizer.close();
				if (error) reject(error);
				else resolve({ audio: audio!, words: words.sort((a, b) => a.start - b.start) });
			};
			const abort = () => finish(new DOMException('Pembacaan dibatalkan.', 'AbortError'));
			const timeout = setTimeout(
				() => finish(new Error('Layanan suara terlalu lama merespons. Silakan coba lagi.')),
				45_000
			);
			signal.addEventListener('abort', abort, { once: true });
			synthesizer.wordBoundary = (_, event) => {
				if (
					settled ||
					event.boundaryType !== sdk.SpeechSynthesisBoundaryType.Word ||
					event.wordLength <= 0
				) {
					return;
				}
				let textOffset = event.textOffset;
				if (ssmlPlan) {
					if (textOffset >= ssmlPlan.bodyStart && textOffset < ssmlPlan.bodyEnd) {
						textOffset = ssmlPlan.toPlainOffset[textOffset - ssmlPlan.bodyStart];
					} else {
						const wordText = (event as { text?: unknown }).text;
						textOffset =
							typeof wordText === 'string' && wordText.length > 0
								? text.indexOf(wordText, fallbackSearchOffset)
								: -1;
					}
				}
				if (textOffset >= 0 && textOffset + event.wordLength <= text.length) {
					fallbackSearchOffset = textOffset + event.wordLength;
					words.push({
						start: event.audioOffset / 10_000_000,
						duration: event.duration / 10_000_000,
						offset: textOffset,
						length: event.wordLength
					});
				}
			};
			const onResult = (result: { reason: number; audioData: ArrayBuffer }) => {
				if (
					result.reason === sdk.ResultReason.SynthesizingAudioCompleted &&
					result.audioData.byteLength
				) {
					finish(undefined, result.audioData);
				} else {
					this.token = undefined;
					finish(new Error('Suara gagal dibuat. Silakan coba lagi.'));
				}
			};
			const onError = () =>
				finish(new Error('Gagal terhubung ke layanan suara. Silakan coba lagi.'));
			try {
				if (ssmlPlan) {
					synthesizer.speakSsmlAsync(ssmlPlan.ssml, onResult, onError);
				} else {
					synthesizer.speakTextAsync(text, onResult, onError);
				}
			} catch {
				finish(new Error('Gagal menyiapkan pembacaan. Silakan coba lagi.'));
			}
		});
	};
}
