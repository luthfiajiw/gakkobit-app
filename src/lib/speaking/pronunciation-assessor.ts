import {
	SpeakingApiError,
	type SpeakingAssessmentTokenData
} from '$features/speaking/domain/entities/speaking.entity';

export interface PronunciationWordScore {
	word: string;
	accuracyScore: number;
	errorType: string;
}

export interface PronunciationAssessmentOutput {
	referenceText: string;
	durationMs: number;
	overallScore: number;
	accuracyScore: number;
	fluencyScore: number;
	completenessScore: number;
	words: PronunciationWordScore[];
	recordingUrl: string | null;
	quotaAfterToken: SpeakingAssessmentTokenData['quota'];
}

export interface PronunciationDetailLike {
	Words?: Array<{
		Word?: string;
		PronunciationAssessment?: {
			AccuracyScore?: number;
			ErrorType?: string;
		};
	}>;
}

export interface PronunciationResultLike {
	pronunciationScore?: number;
	accuracyScore?: number;
	fluencyScore?: number;
	completenessScore?: number;
	detailResult?: PronunciationDetailLike;
}

export class PronunciationAssessorError extends Error {
	constructor(
		message: string,
		public readonly code:
			| 'QUOTA_EXHAUSTED'
			| 'SERVICE_UNAVAILABLE'
			| 'MIC_DENIED'
			| 'MIC_UNSUPPORTED'
			| 'NO_SPEECH'
			| 'CANCELLED'
			| 'UNKNOWN' = 'UNKNOWN'
	) {
		super(message);
		this.name = 'PronunciationAssessorError';
	}
}

export function clampScore(value: unknown): number {
	const num = typeof value === 'number' ? value : Number(value);
	if (!Number.isFinite(num)) return 0;
	return Math.round(Math.min(100, Math.max(0, num)) * 100) / 100;
}

export function clampDurationMs(elapsedMs: number, maxDurationSeconds: number): number {
	const maxMs = Math.max(1000, Math.trunc(maxDurationSeconds) * 1000);
	const clean = Math.trunc(Number.isFinite(elapsedMs) ? elapsedMs : 1);
	return Math.min(maxMs, Math.max(1, clean));
}

export function extractPronunciationWordScores(
	detail?: PronunciationDetailLike | null
): PronunciationWordScore[] {
	if (!detail?.Words || !Array.isArray(detail.Words)) return [];
	return detail.Words.map((entry) => ({
		word: String(entry.Word ?? '').trim(),
		accuracyScore: clampScore(entry.PronunciationAssessment?.AccuracyScore ?? 0),
		errorType: String(entry.PronunciationAssessment?.ErrorType ?? 'None')
	})).filter((entry) => entry.word.length > 0);
}

export function aggregatePronunciationResults(
	results: readonly PronunciationResultLike[]
): Omit<
	PronunciationAssessmentOutput,
	'referenceText' | 'durationMs' | 'recordingUrl' | 'quotaAfterToken'
> {
	if (results.length === 0) {
		throw new PronunciationAssessorError(
			'Suara tidak terdeteksi dengan jelas. Coba dekati mikrofon dan ucapkan kalimat referensi.',
			'NO_SPEECH'
		);
	}

	const count = results.length;
	let overallSum = 0;
	let accuracySum = 0;
	let fluencySum = 0;
	let completenessSum = 0;
	const words: PronunciationWordScore[] = [];

	for (const res of results) {
		overallSum += clampScore(res.pronunciationScore ?? 0);
		accuracySum += clampScore(res.accuracyScore ?? 0);
		fluencySum += clampScore(res.fluencyScore ?? 0);
		completenessSum += clampScore(res.completenessScore ?? 0);
		words.push(...extractPronunciationWordScores(res.detailResult));
	}

	return {
		overallScore: clampScore(overallSum / count),
		accuracyScore: clampScore(accuracySum / count),
		fluencyScore: clampScore(fluencySum / count),
		completenessScore: clampScore(completenessSum / count),
		words
	};
}

export interface PronunciationAssessorDeps {
	issueToken: () => Promise<SpeakingAssessmentTokenData>;
	loadSpeechSdk?: () => Promise<typeof import('microsoft-cognitiveservices-speech-sdk')>;
	getUserMedia?: (constraints: MediaStreamConstraints) => Promise<MediaStream>;
	createMediaRecorder?: (stream: MediaStream) => MediaRecorder;
	createObjectUrl?: (blob: Blob) => string;
	revokeObjectUrl?: (url: string) => void;
	now?: () => number;
}

export interface PronunciationSessionCallbacks {
	onCountdown?: (remainingSeconds: number, maxSeconds: number) => void;
	onAutoStop?: () => void;
}

export interface ActiveRecordingSession {
	maxDurationSeconds: number;
	stopAndEvaluate: () => Promise<PronunciationAssessmentOutput>;
	cancel: () => void;
}

function pickSupportedRecorderMime(): string | undefined {
	if (typeof MediaRecorder === 'undefined' || typeof MediaRecorder.isTypeSupported !== 'function') {
		return undefined;
	}
	for (const mime of ['audio/webm;codecs=opus', 'audio/webm', 'audio/mp4', 'audio/ogg']) {
		if (MediaRecorder.isTypeSupported(mime)) return mime;
	}
	return undefined;
}

export class BrowserPronunciationAssessor {
	private activeObjectUrls = new Set<string>();
	private readonly loadSpeechSdk: () => Promise<typeof import('microsoft-cognitiveservices-speech-sdk')>;
	private readonly createObjectUrl: (blob: Blob) => string;
	private readonly revokeObjectUrlFn: (url: string) => void;
	private readonly now: () => number;

	constructor(private readonly deps: PronunciationAssessorDeps) {
		this.loadSpeechSdk =
			deps.loadSpeechSdk ?? (() => import('microsoft-cognitiveservices-speech-sdk'));
		this.createObjectUrl = deps.createObjectUrl ?? ((blob) => URL.createObjectURL(blob));
		this.revokeObjectUrlFn = deps.revokeObjectUrl ?? ((url) => URL.revokeObjectURL(url));
		this.now = deps.now ?? (() => Date.now());
	}

	revokeUrl(url: string | null | undefined): void {
		if (!url) return;
		if (this.activeObjectUrls.has(url)) {
			this.activeObjectUrls.delete(url);
		}
		try {
			this.revokeObjectUrlFn(url);
		} catch {
			// Ignore revoke errors during teardown.
		}
	}

	destroy(): void {
		for (const url of this.activeObjectUrls) {
			try {
				this.revokeObjectUrlFn(url);
			} catch {
				// Ignore revoke errors during teardown.
			}
		}
		this.activeObjectUrls.clear();
	}

	async startSession(
		referenceText: string,
		callbacks: PronunciationSessionCallbacks = {}
	): Promise<ActiveRecordingSession> {
		const trimmedRef = referenceText.trim();
		if (!trimmedRef) {
			throw new PronunciationAssessorError('Teks referensi pelafalan kosong.');
		}

		let tokenData: SpeakingAssessmentTokenData;
		try {
			tokenData = await this.deps.issueToken();
		} catch (cause) {
			if (cause instanceof SpeakingApiError) {
				if (cause.status === 429) {
					throw new PronunciationAssessorError(cause.message, 'QUOTA_EXHAUSTED');
				}
				if (cause.status === 503 || cause.status === 502 || cause.status === 504) {
					throw new PronunciationAssessorError(cause.message, 'SERVICE_UNAVAILABLE');
				}
				throw new PronunciationAssessorError(cause.message);
			}
			throw new PronunciationAssessorError('Gagal meminta izin penilaian pelafalan.');
		}

		const getUserMedia =
			this.deps.getUserMedia ??
			((constraints: MediaStreamConstraints) => {
				if (typeof navigator === 'undefined' || !navigator.mediaDevices?.getUserMedia) {
					return Promise.reject(
						new PronunciationAssessorError(
							'Browser ini tidak mendukung perekaman mikrofon.',
							'MIC_UNSUPPORTED'
						)
					);
				}
				return navigator.mediaDevices.getUserMedia(constraints);
			});

		let stream: MediaStream;
		try {
			stream = await getUserMedia({
				audio: {
					echoCancellation: true,
					noiseSuppression: true,
					autoGainControl: true
				}
			});
		} catch (cause) {
			if (cause instanceof PronunciationAssessorError) throw cause;
			throw new PronunciationAssessorError(
				'Akses mikrofon ditolak atau tidak ditemukan. Izinkan akses mikrofon di browser Anda.',
				'MIC_DENIED'
			);
		}

		const sdk = await this.loadSpeechSdk().catch(() => {
			stream.getTracks().forEach((track) => track.stop());
			throw new PronunciationAssessorError(
				'Gagal memuat SDK penilaian pelafalan.',
				'SERVICE_UNAVAILABLE'
			);
		});

		const maxDurationSeconds = Math.max(1, tokenData.quota.max_duration_seconds || 15);
		const speechConfig = sdk.SpeechConfig.fromAuthorizationToken(tokenData.token, tokenData.region);
		speechConfig.speechRecognitionLanguage = 'ja-JP';

		const audioConfig = sdk.AudioConfig.fromStreamInput(stream);
		const recognizer = new sdk.SpeechRecognizer(speechConfig, audioConfig);
		const pronConfig = new sdk.PronunciationAssessmentConfig(
			trimmedRef,
			sdk.PronunciationAssessmentGradingSystem.HundredMark,
			sdk.PronunciationAssessmentGranularity.Phoneme,
			true
		);
		pronConfig.applyTo(recognizer);

		const chunks: BlobPart[] = [];
		let recorder: MediaRecorder | null = null;
		let recorderStopped: Promise<void> = Promise.resolve();

		try {
			if (this.deps.createMediaRecorder) {
				recorder = this.deps.createMediaRecorder(stream);
			} else if (typeof MediaRecorder !== 'undefined') {
				const mimeType = pickSupportedRecorderMime();
				recorder = mimeType ? new MediaRecorder(stream, { mimeType }) : new MediaRecorder(stream);
			}
			if (recorder) {
				recorder.ondataavailable = (ev) => {
					if (ev.data && ev.data.size > 0) chunks.push(ev.data);
				};
				recorderStopped = new Promise<void>((resolve) => {
					if (!recorder) {
						resolve();
						return;
					}
					recorder.onstop = () => resolve();
				});
				recorder.start(250);
			}
		} catch {
			// Side-by-side playback is optional if MediaRecorder cannot initialize; SDK assessment continues.
			recorder = null;
		}

		const collected: PronunciationResultLike[] = [];
		let canceledMessage: string | null = null;
		let stopped = false;
		const startedAt = this.now();
		let remainingSeconds = maxDurationSeconds;
		callbacks.onCountdown?.(remainingSeconds, maxDurationSeconds);

		recognizer.recognized = (_sender, event) => {
			if (event.result?.reason === sdk.ResultReason.RecognizedSpeech && event.result.text?.trim()) {
				collected.push(sdk.PronunciationAssessmentResult.fromResult(event.result));
			}
		};

		recognizer.canceled = (_sender, event) => {
			if (event.reason === sdk.CancellationReason.Error) {
				canceledMessage =
					event.errorDetails || 'Koneksi ke layanan penilaian pelafalan Azure terputus.';
			}
		};

		await new Promise<void>((resolve, reject) => {
			recognizer.startContinuousRecognitionAsync(
				() => resolve(),
				(err) =>
					reject(
						new PronunciationAssessorError(
							err || 'Gagal memulai perekaman suara.',
							'SERVICE_UNAVAILABLE'
						)
					)
			);
		}).catch((err) => {
			stream.getTracks().forEach((track) => track.stop());
			try {
				recognizer.close();
			} catch {
				// Ignore close errors on failure cleanup.
			}
			throw err;
		});

		const cleanupTimers = () => {
			clearInterval(countdownInterval);
			clearTimeout(maxTimeout);
		};

		const stopHardware = async (): Promise<{ recordingUrl: string | null; durationMs: number }> => {
			if (stopped) {
				return {
					recordingUrl: null,
					durationMs: clampDurationMs(this.now() - startedAt, maxDurationSeconds)
				};
			}
			stopped = true;
			cleanupTimers();
			const durationMs = clampDurationMs(this.now() - startedAt, maxDurationSeconds);

			await new Promise<void>((resolve) => {
				recognizer.stopContinuousRecognitionAsync(
					() => resolve(),
					() => resolve()
				);
			});

			try {
				recognizer.close();
			} catch {
				// Ignore close errors.
			}

			if (recorder && recorder.state !== 'inactive') {
				recorder.stop();
				await Promise.race([
					recorderStopped,
					new Promise<void>((resolve) => setTimeout(resolve, 400))
				]);
			}

			stream.getTracks().forEach((track) => track.stop());

			let recordingUrl: string | null = null;
			if (chunks.length > 0 && typeof Blob !== 'undefined') {
				const blob = new Blob(chunks, { type: recorder?.mimeType || 'audio/webm' });
				recordingUrl = this.createObjectUrl(blob);
				this.activeObjectUrls.add(recordingUrl);
			}

			return { recordingUrl, durationMs };
		};

		const countdownInterval = setInterval(() => {
			remainingSeconds = Math.max(0, remainingSeconds - 1);
			callbacks.onCountdown?.(remainingSeconds, maxDurationSeconds);
		}, 1000);

		const maxTimeout = setTimeout(() => {
			callbacks.onCountdown?.(0, maxDurationSeconds);
			callbacks.onAutoStop?.();
		}, maxDurationSeconds * 1000);

		const evaluate = async (): Promise<PronunciationAssessmentOutput> => {
			const { recordingUrl, durationMs } = await stopHardware();
			if (canceledMessage && collected.length === 0) {
				this.revokeUrl(recordingUrl);
				throw new PronunciationAssessorError(canceledMessage, 'CANCELLED');
			}
			try {
				const aggregated = aggregatePronunciationResults(collected);
				return {
					referenceText: trimmedRef,
					durationMs,
					...aggregated,
					recordingUrl,
					quotaAfterToken: tokenData.quota
				};
			} catch (err) {
				this.revokeUrl(recordingUrl);
				throw err;
			}
		};

		return {
			maxDurationSeconds,
			stopAndEvaluate: evaluate,
			cancel: () => {
				if (stopped) return;
				stopped = true;
				cleanupTimers();
				try {
					recognizer.stopContinuousRecognitionAsync(
						() => recognizer.close(),
						() => recognizer.close()
					);
				} catch {
					// Ignore close errors.
				}
				if (recorder && recorder.state !== 'inactive') {
					try {
						recorder.stop();
					} catch {
						// Ignore stop errors.
					}
				}
				stream.getTracks().forEach((track) => track.stop());
			}
		};
	}
}
