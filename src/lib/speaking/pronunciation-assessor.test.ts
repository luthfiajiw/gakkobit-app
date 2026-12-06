import { afterEach, describe, expect, it, vi } from 'vitest';
import { SpeakingApiError } from '$features/speaking/domain/entities/speaking.entity';
import {
	aggregatePronunciationResults,
	BrowserPronunciationAssessor,
	clampDurationMs,
	clampScore,
	PronunciationAssessorError
} from './pronunciation-assessor';

describe('pronunciation-assessor helpers', () => {
	it('clamps scores to [0, 100] and rounds to 2 decimals', () => {
		expect(clampScore(88.456)).toBe(88.46);
		expect(clampScore(-5)).toBe(0);
		expect(clampScore(120)).toBe(100);
		expect(clampScore(Number.NaN)).toBe(0);
	});

	it('clamps durationMs to [1, maxDurationSeconds * 1000]', () => {
		expect(clampDurationMs(0, 15)).toBe(1);
		expect(clampDurationMs(3450, 15)).toBe(3450);
		expect(clampDurationMs(22000, 15)).toBe(15000);
	});

	it('aggregates utterance and per-word scores and throws NO_SPEECH when empty', () => {
		expect(() => aggregatePronunciationResults([])).toThrow(PronunciationAssessorError);

		const res = aggregatePronunciationResults([
			{
				pronunciationScore: 90,
				accuracyScore: 92,
				fluencyScore: 88,
				completenessScore: 100,
				detailResult: {
					Words: [
						{ Word: 'おはよう', PronunciationAssessment: { AccuracyScore: 95, ErrorType: 'None' } },
						{ Word: 'ございます', PronunciationAssessment: { AccuracyScore: 78, ErrorType: 'Mispronunciation' } }
					]
				}
			}
		]);

		expect(res.overallScore).toBe(90);
		expect(res.accuracyScore).toBe(92);
		expect(res.fluencyScore).toBe(88);
		expect(res.completenessScore).toBe(100);
		expect(res.words).toEqual([
			{ word: 'おはよう', accuracyScore: 95, errorType: 'None' },
			{ word: 'ございます', accuracyScore: 78, errorType: 'Mispronunciation' }
		]);
	});
});

describe('BrowserPronunciationAssessor', () => {
	afterEach(() => {
		vi.useRealTimers();
	});

	it('maps 429 and 503 token errors cleanly without requesting mic permission', async () => {
		const getUserMedia = vi.fn();
		const assessor429 = new BrowserPronunciationAssessor({
			issueToken: vi.fn().mockRejectedValue(new SpeakingApiError(429, 'Kuota harian habis')),
			getUserMedia
		});

		await expect(assessor429.startSession('おはようございます')).rejects.toMatchObject({
			code: 'QUOTA_EXHAUSTED',
			message: 'Kuota harian habis'
		});
		expect(getUserMedia).not.toHaveBeenCalled();

		const assessor503 = new BrowserPronunciationAssessor({
			issueToken: vi.fn().mockRejectedValue(new SpeakingApiError(503, 'Azure belum siap')),
			getUserMedia
		});

		await expect(assessor503.startSession('おはようございます')).rejects.toMatchObject({
			code: 'SERVICE_UNAVAILABLE',
			message: 'Azure belum siap'
		});
	});

	it('records, evaluates via mocked Azure SDK, creates local object URL, and revokes on destroy', async () => {
		let nowMs = 1000;
		const trackStop = vi.fn();
		const fakeStream = { getTracks: () => [{ stop: trackStop }] } as unknown as MediaStream;
		const revokeSpy = vi.fn();
		const createSpy = vi.fn().mockReturnValue('blob:local-recording-1');

		let recognizerInstance: {
			recognized?: (s: unknown, e: unknown) => void;
			canceled?: (s: unknown, e: unknown) => void;
			startContinuousRecognitionAsync: (cb?: () => void) => void;
			stopContinuousRecognitionAsync: (cb?: () => void) => void;
			close: () => void;
		} | null = null;

		const fakeSdk = {
			ResultReason: { RecognizedSpeech: 3 },
			CancellationReason: { Error: 1 },
			PronunciationAssessmentGradingSystem: { HundredMark: 2 },
			PronunciationAssessmentGranularity: { Phoneme: 1 },
			SpeechConfig: {
				fromAuthorizationToken: vi.fn(() => ({ speechRecognitionLanguage: '' }))
			},
			AudioConfig: {
				fromStreamInput: vi.fn(() => ({}))
			},
			PronunciationAssessmentConfig: class {
				applyTo = vi.fn();
			},
			PronunciationAssessmentResult: {
				fromResult: vi.fn((r: { score: number }) => ({
					pronunciationScore: r.score,
					accuracyScore: 91,
					fluencyScore: 87,
					completenessScore: 95,
					detailResult: {
						Words: [{ Word: '学校', PronunciationAssessment: { AccuracyScore: 91, ErrorType: 'None' } }]
					}
				}))
			},
			SpeechRecognizer: class {
				recognized?: (s: unknown, e: unknown) => void;
				canceled?: (s: unknown, e: unknown) => void;
				startContinuousRecognitionAsync = (cb?: () => void) => cb?.();
				stopContinuousRecognitionAsync = (cb?: () => void) => cb?.();
				close = vi.fn();
				constructor() {
					// eslint-disable-next-line @typescript-eslint/no-this-alias
					recognizerInstance = this;
				}
			}
		};

		const fakeRecorder = {
			state: 'recording',
			mimeType: 'audio/webm',
			ondataavailable: null as ((ev: { data: Blob }) => void) | null,
			onstop: null as (() => void) | null,
			start: vi.fn(),
			stop: vi.fn(function (this: {
				ondataavailable: ((ev: { data: Blob }) => void) | null;
				onstop: (() => void) | null;
			}) {
				this.ondataavailable?.({ data: new Blob(['abc'], { type: 'audio/webm' }) });
				this.onstop?.();
			})
		} as unknown as MediaRecorder;

		const assessor = new BrowserPronunciationAssessor({
			issueToken: vi.fn().mockResolvedValue({
				token: 'tok-1',
				region: 'southeastasia',
				expires_at: '2026-12-05T15:00:00Z',
				quota: {
					daily_limit: 50,
					used_today: 2,
					remaining: 48,
					max_duration_seconds: 15,
					local_day: '2026-12-05'
				}
			}),
			loadSpeechSdk: async () => fakeSdk as unknown as typeof import('microsoft-cognitiveservices-speech-sdk'),
			getUserMedia: vi.fn().mockResolvedValue(fakeStream),
			createMediaRecorder: () => fakeRecorder,
			createObjectUrl: createSpy,
			revokeObjectUrl: revokeSpy,
			now: () => nowMs
		});

		const session = await assessor.startSession('学校へ行きます');
		nowMs = 4200; // 3200 ms elapsed
		recognizerInstance!.recognized?.(null, {
			result: { reason: 3, text: '学校へ行きます', score: 89 }
		});

		const output = await session.stopAndEvaluate();
		expect(output.overallScore).toBe(89);
		expect(output.durationMs).toBe(3200);
		expect(output.recordingUrl).toBe('blob:local-recording-1');
		expect(output.words[0]).toEqual({ word: '学校', accuracyScore: 91, errorType: 'None' });
		expect(trackStop).toHaveBeenCalledTimes(1);

		assessor.destroy();
		expect(revokeSpy).toHaveBeenCalledWith('blob:local-recording-1');
	});
});
