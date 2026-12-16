import type {
	JlptActiveQuestion,
	JlptAnswerInput,
	JlptAttemptState,
	JlptSessionAttemptSummary
} from '../../domain/entities/jlpt.entity';

/**
 * Computes client-vs-server clock offset in milliseconds:
 * serverTimeMs - clientNowMs.
 * Add this offset to Date.now() to get an accurate estimate of current server time.
 */
export function computeServerClockOffsetMs(
	serverNowIso: string | null | undefined,
	clientNowMs = Date.now()
): number {
	if (!serverNowIso) return 0;
	const parsed = Date.parse(serverNowIso);
	if (!Number.isFinite(parsed)) return 0;
	return parsed - clientNowMs;
}

/**
 * Computes remaining whole seconds until `expiresAtIso` using the server clock offset.
 * Always returns >= 0.
 */
export function computeRemainingSeconds(
	expiresAtIso: string | null | undefined,
	serverClockOffsetMs: number,
	clientNowMs = Date.now()
): number {
	if (!expiresAtIso) return 0;
	const expiresMs = Date.parse(expiresAtIso);
	if (!Number.isFinite(expiresMs)) return 0;
	const estimatedServerNowMs = clientNowMs + serverClockOffsetMs;
	const remainingMs = expiresMs - estimatedServerNowMs;
	return Math.max(0, Math.ceil(remainingMs / 1000));
}

export function formatCountdownClock(totalSeconds: number): string {
	const safe = Math.max(0, Math.floor(totalSeconds));
	const hours = Math.floor(safe / 3600);
	const mins = Math.floor((safe % 3600) / 60);
	const secs = safe % 60;
	if (hours > 0) {
		return `${hours}:${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`;
	}
	return `${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`;
}

export function formatResumeWindowRemaining(
	resumeUntilIso: string | null | undefined,
	serverClockOffsetMs = 0,
	clientNowMs = Date.now()
): string {
	const secs = computeRemainingSeconds(resumeUntilIso, serverClockOffsetMs, clientNowMs);
	if (secs <= 0) return 'Waktu lanjut berakhir';
	const hours = Math.floor(secs / 3600);
	const mins = Math.floor((secs % 3600) / 60);
	if (hours > 0) {
		return `${hours} jam ${mins} menit tersisa`;
	}
	return `${Math.max(1, mins)} menit tersisa`;
}

export function getNextPendingSession(
	attempt: JlptAttemptState | null | undefined
): JlptSessionAttemptSummary | null {
	if (!attempt) return null;
	const sorted = [...attempt.sessions].sort((a, b) => a.order_index - b.order_index);
	const inProgress = sorted.find((s) => s.status === 'in_progress');
	if (inProgress) return inProgress;
	return sorted.find((s) => s.status === 'not_started') ?? null;
}

export function hasCompletedAnySession(attempt: JlptAttemptState | null | undefined): boolean {
	if (!attempt) return false;
	return attempt.sessions.some((s) => s.status === 'submitted' || s.status === 'expired');
}

export function buildAnswerInputs(
	questions: readonly JlptActiveQuestion[],
	selections: Readonly<Record<string, number>>
): JlptAnswerInput[] {
	const answers: JlptAnswerInput[] = [];
	for (const q of questions) {
		const selected = selections[q.question_id];
		if (typeof selected === 'number' && Number.isInteger(selected) && selected >= 0) {
			answers.push({ question_id: q.question_id, selected_index: selected });
		}
	}
	return answers;
}

export function countAnsweredQuestions(
	questions: readonly JlptActiveQuestion[],
	selections: Readonly<Record<string, number>>
): number {
	return buildAnswerInputs(questions, selections).length;
}

export function getTimerUrgency(remainingSeconds: number): 'normal' | 'warning' | 'critical' {
	if (remainingSeconds <= 60) return 'critical';
	if (remainingSeconds <= 300) return 'warning';
	return 'normal';
}

export function formatAttemptDate(iso: string | null | undefined): string {
	if (!iso) return '—';
	const date = new Date(iso);
	if (Number.isNaN(date.getTime())) return '—';
	return new Intl.DateTimeFormat('id-ID', {
		dateStyle: 'medium',
		timeStyle: 'short'
	}).format(date);
}
