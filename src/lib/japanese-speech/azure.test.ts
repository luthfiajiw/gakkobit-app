import { afterEach, describe, expect, it, vi } from 'vitest';
import { AzureJapaneseSpeech } from './azure';

interface FakeSynth {
	ssml?: string;
	complete?: (result: { reason: number; audioData: ArrayBuffer }) => void;
	error?: (err: string) => void;
	close: ReturnType<typeof vi.fn>;
}

const mock = vi.hoisted(() => ({ instances: [] as FakeSynth[] }));

vi.mock('microsoft-cognitiveservices-speech-sdk', () => ({
	SpeechConfig: { fromAuthorizationToken: vi.fn(() => ({})) },
	SpeechSynthesisOutputFormat: { Riff24Khz16BitMonoPcm: 1 },
	ResultReason: { SynthesizingAudioCompleted: 1, Canceled: 2 },
	SpeechSynthesizer: class {
		close = vi.fn();
		ssml?: string;
		complete?: FakeSynth['complete'];
		error?: FakeSynth['error'];
		constructor() {
			mock.instances.push(this);
		}
		speakSsmlAsync(ssml: string, complete: FakeSynth['complete'], error: FakeSynth['error']) {
			this.ssml = ssml;
			this.complete = complete;
			this.error = error;
		}
	}
}));

afterEach(() => {
	mock.instances.length = 0;
	vi.useRealTimers();
});

const credentials = () => ({
	token: 'temporary-token',
	region: 'southeastasia',
	expires_at: new Date(Date.now() + 540_000).toISOString()
});

describe('AzureJapaneseSpeech', () => {
	it('synthesizes XML-escaped SSML with selected voice and rate, and reuses then refreshes token', async () => {
		const fetchToken = vi.fn().mockImplementation(async () => credentials());
		const azure = new AzureJapaneseSpeech(fetchToken);

		const first = azure.synthesize(
			'がっこう & <テスト>',
			{ voice: 'ja-JP-KeitaNeural', rate: 0.8 },
			new AbortController().signal
		);
		await vi.waitFor(() => expect(mock.instances).toHaveLength(1));
		expect(mock.instances[0].ssml).toContain('voice name="ja-JP-KeitaNeural"');
		expect(mock.instances[0].ssml).toContain('prosody rate="-20%"');
		expect(mock.instances[0].ssml).toContain('がっこう &amp; &lt;テスト&gt;');
		mock.instances[0].complete?.({ reason: 1, audioData: new ArrayBuffer(16) });
		expect((await first).byteLength).toBe(16);
		expect(mock.instances[0].close).toHaveBeenCalledOnce();

		// Reuses cached token within expiry window.
		const second = azure.synthesize(
			'せんせい',
			{ voice: 'ja-JP-NanamiNeural', rate: 1.0 },
			new AbortController().signal
		);
		await vi.waitFor(() => expect(mock.instances).toHaveLength(2));
		expect(mock.instances[1].ssml).toContain('voice name="ja-JP-NanamiNeural"');
		expect(mock.instances[1].ssml).toContain('prosody rate="0%"');
		mock.instances[1].complete?.({ reason: 1, audioData: new ArrayBuffer(8) });
		await second;
		expect(fetchToken).toHaveBeenCalledOnce();

		// Refreshes token once within 5s expiry buffer.
		const clock = vi.spyOn(Date, 'now').mockReturnValue(Date.now() + 536_000);
		const third = azure.synthesize(
			'ほん',
			{ voice: 'ja-JP-NanamiNeural', rate: 1.0 },
			new AbortController().signal
		);
		await vi.waitFor(() => expect(mock.instances).toHaveLength(3));
		mock.instances[2].complete?.({ reason: 1, audioData: new ArrayBuffer(8) });
		await third;
		expect(fetchToken).toHaveBeenCalledTimes(2);
		clock.mockRestore();
	});

	it('cancels synthesis on abort, closes synthesizer, and rejects expired tokens', async () => {
		const azure = new AzureJapaneseSpeech(async () => credentials());
		const abort = new AbortController();
		const pending = azure.synthesize(
			'がっこう',
			{ voice: 'ja-JP-NanamiNeural', rate: 1.0 },
			abort.signal
		);
		const rejected = expect(pending).rejects.toMatchObject({ name: 'AbortError' });
		await vi.waitFor(() => expect(mock.instances).toHaveLength(1));
		abort.abort();
		await rejected;
		expect(mock.instances[0].close).toHaveBeenCalledOnce();

		const expiredAzure = new AzureJapaneseSpeech(async () => ({
			...credentials(),
			expires_at: new Date(0).toISOString()
		}));
		await expect(
			expiredAzure.synthesize(
				'がっこう',
				{ voice: 'ja-JP-NanamiNeural', rate: 1.0 },
				new AbortController().signal
			)
		).rejects.toThrow('kedaluwarsa');
	});

	it('clears cached token and surfaces Indonesian error when Azure synthesis fails', async () => {
		const fetchToken = vi.fn().mockImplementation(async () => credentials());
		const azure = new AzureJapaneseSpeech(fetchToken);

		const first = azure.synthesize(
			'がっこう',
			{ voice: 'ja-JP-NanamiNeural', rate: 1.0 },
			new AbortController().signal
		);
		await vi.waitFor(() => expect(mock.instances).toHaveLength(1));
		mock.instances[0].complete?.({ reason: 2, audioData: new ArrayBuffer(0) });
		await expect(first).rejects.toThrow('Suara gagal dibuat');

		// Next attempt fetches a fresh token because the failed call invalidated the cached one.
		const second = azure.synthesize(
			'がっこう',
			{ voice: 'ja-JP-NanamiNeural', rate: 1.0 },
			new AbortController().signal
		);
		await vi.waitFor(() => expect(mock.instances).toHaveLength(2));
		mock.instances[1].complete?.({ reason: 1, audioData: new ArrayBuffer(12) });
		await second;
		expect(fetchToken).toHaveBeenCalledTimes(2);
	});
});
