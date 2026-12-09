import { afterEach, describe, expect, it, vi } from 'vitest';
import { AzureLessonSpeech } from './azure';

interface FakeSynth {
	text?: string;
	ssml?: string;
	wordBoundary?: (
		sender: unknown,
		event: {
			audioOffset: number;
			duration: number;
			textOffset: number;
			wordLength: number;
			boundaryType: number;
			text?: string;
		}
	) => void;
	complete?: (result: { reason: number; audioData: ArrayBuffer }) => void;
	close: ReturnType<typeof vi.fn>;
}
const mock = vi.hoisted(() => ({ instances: [] as FakeSynth[] }));
vi.mock('microsoft-cognitiveservices-speech-sdk', () => ({
	SpeechConfig: { fromAuthorizationToken: vi.fn(() => ({ setProperty: vi.fn() })) },
	SpeechSynthesisOutputFormat: { Riff24Khz16BitMonoPcm: 1 },
	PropertyId: { SpeechServiceResponse_RequestWordBoundary: 1 },
	SpeechSynthesisBoundaryType: { Word: 1 },
	ResultReason: { SynthesizingAudioCompleted: 1 },
	SpeechSynthesizer: class {
		close = vi.fn();
		text?: string;
		ssml?: string;
		complete?: FakeSynth['complete'];
		constructor() {
			mock.instances.push(this);
		}
		speakTextAsync(text: string, complete: FakeSynth['complete']) {
			this.text = text;
			this.complete = complete;
		}
		speakSsmlAsync(ssml: string, complete: FakeSynth['complete']) {
			this.ssml = ssml;
			this.complete = complete;
		}
	}
}));

afterEach(() => {
	mock.instances.length = 0;
	vi.useRealTimers();
});
const credentials = () => ({
	token: 'temporary',
	region: 'southeastasia',
	expires_at: new Date(Date.now() + 540_000).toISOString()
});

describe('Azure lesson synthesis', () => {
	it('times out stalled synthesis and closes its connection', async () => {
		const azure = new AzureLessonSpeech(async () => credentials());
		const pending = azure.synthesize('baca', 'id-ID-GadisNeural', new AbortController().signal);
		await vi.waitFor(() => expect(mock.instances).toHaveLength(1));
		// The timeout was registered with real timers; fake its scheduling for a second synthesis.
		mock.instances[0].complete?.({ reason: 1, audioData: new ArrayBuffer(10) });
		await pending;
		vi.useFakeTimers();
		const stalled = azure.synthesize('lama', 'id-ID-GadisNeural', new AbortController().signal);
		const rejected = expect(stalled).rejects.toThrow('terlalu lama');
		await vi.waitFor(() => expect(mock.instances).toHaveLength(2));
		await vi.advanceTimersByTimeAsync(45_000);
		await rejected;
		expect(mock.instances[1].close).toHaveBeenCalledOnce();
	});
	it('collects word timing before playback, ignores non-word/invalid offsets, and reuses then refreshes tokens', async () => {
		const fetch = vi.fn().mockImplementation(async () => credentials());
		const azure = new AzureLessonSpeech(fetch);
		const first = azure.synthesize(
			'🎯 baca あい',
			'id-ID-GadisNeural',
			new AbortController().signal
		);
		await vi.waitFor(() => expect(mock.instances).toHaveLength(1));
		const instance = mock.instances[0];
		instance.wordBoundary?.(null, {
			audioOffset: 5_000_000,
			duration: 2_000_000,
			textOffset: 3,
			wordLength: 4,
			boundaryType: 1
		});
		instance.wordBoundary?.(null, {
			audioOffset: 0,
			duration: 0,
			textOffset: -1,
			wordLength: 4,
			boundaryType: 1
		});
		instance.wordBoundary?.(null, {
			audioOffset: 0,
			duration: 0,
			textOffset: 0,
			wordLength: 2,
			boundaryType: 2
		});
		instance.complete?.({ reason: 1, audioData: new ArrayBuffer(10) });
		expect((await first).words).toEqual([{ start: 0.5, duration: 0.2, offset: 3, length: 4 }]);
		expect(instance.close).toHaveBeenCalledOnce();
		const second = azure.synthesize('あい', 'ja-JP-NanamiNeural', new AbortController().signal);
		await vi.waitFor(() => expect(mock.instances).toHaveLength(2));
		mock.instances[1].complete?.({ reason: 1, audioData: new ArrayBuffer(10) });
		await second;
		expect(fetch).toHaveBeenCalledOnce();
		const clock = vi.spyOn(Date, 'now').mockReturnValue(Date.now() + 540_000);
		const third = azure.synthesize('baca', 'id-ID-GadisNeural', new AbortController().signal);
		await vi.waitFor(() => expect(mock.instances).toHaveLength(3));
		mock.instances[2].complete?.({ reason: 1, audioData: new ArrayBuffer(10) });
		await third;
		expect(fetch).toHaveBeenCalledTimes(2);
		clock.mockRestore();
	});

	it('cancels synthesis, closes the connection and ignores a late success callback', async () => {
		const azure = new AzureLessonSpeech(async () => credentials());
		const abort = new AbortController();
		const pending = azure.synthesize('baca', 'id-ID-GadisNeural', abort.signal);
		const rejected = expect(pending).rejects.toMatchObject({ name: 'AbortError' });
		await vi.waitFor(() => expect(mock.instances).toHaveLength(1));
		abort.abort();
		await rejected;
		mock.instances[0].complete?.({ reason: 1, audioData: new ArrayBuffer(10) });
		expect(mock.instances[0].close).toHaveBeenCalledOnce();
	});

	it('rejects expired credentials without opening an Azure connection', async () => {
		const azure = new AzureLessonSpeech(async () => ({
			...credentials(),
			expires_at: new Date(0).toISOString()
		}));
		await expect(
			azure.synthesize('baca', 'id-ID-GadisNeural', new AbortController().signal)
		).rejects.toThrow('kedaluwarsa');
		expect(mock.instances).toHaveLength(0);
	});

	it('slows Japanese speech to 0.85 via SSML prosody while keeping Indonesian at default speed and mapping word offsets back to plain text', async () => {
		const azure = new AzureLessonSpeech(async () => credentials());

		const idPromise = azure.synthesize('Halo', 'id-ID-GadisNeural', new AbortController().signal);
		await vi.waitFor(() => expect(mock.instances).toHaveLength(1));
		expect(mock.instances[0].text).toBe('Halo');
		expect(mock.instances[0].ssml).toBeUndefined();
		mock.instances[0].complete?.({ reason: 1, audioData: new ArrayBuffer(10) });
		await idPromise;

		const text = 'あ&い>う';
		const jaPromise = azure.synthesize(text, 'ja-JP-NanamiNeural', new AbortController().signal);
		await vi.waitFor(() => expect(mock.instances).toHaveLength(2));
		const jaSynth = mock.instances[1];
		expect(jaSynth.text).toBeUndefined();
		expect(jaSynth.ssml).toBe(
			'<speak version="1.0" xmlns="http://www.w3.org/2001/10/synthesis" xml:lang="ja-JP"><voice name="ja-JP-NanamiNeural"><prosody rate="-15%">あ&amp;い&gt;う</prosody></voice></speak>'
		);

		const ssml = jaSynth.ssml!;
		jaSynth.wordBoundary?.(null, {
			audioOffset: 1_000_000,
			duration: 1_000_000,
			textOffset: ssml.indexOf('あ'),
			wordLength: 1,
			boundaryType: 1,
			text: 'あ'
		});
		jaSynth.wordBoundary?.(null, {
			audioOffset: 2_000_000,
			duration: 1_000_000,
			textOffset: ssml.indexOf('&amp;'),
			wordLength: 1,
			boundaryType: 1,
			text: '&'
		});
		jaSynth.wordBoundary?.(null, {
			audioOffset: 3_000_000,
			duration: 1_000_000,
			textOffset: ssml.indexOf('い&gt;'),
			wordLength: 1,
			boundaryType: 1,
			text: 'い'
		});
		// Simulate SDK matching '>' in the opening <speak> tag (outside the body) and falling back via event.text.
		jaSynth.wordBoundary?.(null, {
			audioOffset: 4_000_000,
			duration: 1_000_000,
			textOffset: ssml.indexOf('>'),
			wordLength: 1,
			boundaryType: 1,
			text: '>'
		});
		jaSynth.wordBoundary?.(null, {
			audioOffset: 5_000_000,
			duration: 1_000_000,
			textOffset: -1,
			wordLength: 1,
			boundaryType: 1,
			text: 'う'
		});
		jaSynth.complete?.({ reason: 1, audioData: new ArrayBuffer(10) });

		const result = await jaPromise;
		expect(result.words.map((w) => text.slice(w.offset, w.offset + w.length))).toEqual([
			'あ',
			'&',
			'い',
			'>',
			'う'
		]);
		expect(result.words.map((w) => w.offset)).toEqual([0, 1, 2, 3, 4]);
	});
});
