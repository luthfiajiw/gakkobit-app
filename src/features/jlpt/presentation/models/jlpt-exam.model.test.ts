import { describe, expect, it } from 'vitest';
import type { JlptActiveQuestion, JlptAttemptState } from '../../domain/entities/jlpt.entity';
import {
	buildAnswerInputs,
	computeRemainingSeconds,
	computeServerClockOffsetMs,
	countAnsweredQuestions,
	formatCountdownClock,
	formatResumeWindowRemaining,
	getNextPendingSession,
	getTimerUrgency,
	hasCompletedAnySession
} from './jlpt-exam.model';

describe('jlpt-exam.model', () => {
	it('computes server clock offset and remaining seconds accurately with clock skew', () => {
		const clientNow = Date.parse('2026-12-12T06:00:00Z');
		// Server is 30 seconds ahead of client
		const offset = computeServerClockOffsetMs('2026-12-12T06:00:30Z', clientNow);
		expect(offset).toBe(30_000);

		// Session expires at 06:05:30Z -> exactly 5 minutes (300s) remaining from server time
		const remaining = computeRemainingSeconds('2026-12-12T06:05:30Z', offset, clientNow);
		expect(remaining).toBe(300);

		// Expired session clamps to 0
		const expired = computeRemainingSeconds('2026-12-12T06:00:10Z', offset, clientNow);
		expect(expired).toBe(0);
	});

	it('formats countdown clocks and timer urgency thresholds', () => {
		expect(formatCountdownClock(0)).toBe('00:00');
		expect(formatCountdownClock(65)).toBe('01:05');
		expect(formatCountdownClock(3661)).toBe('1:01:01');

		expect(getTimerUrgency(600)).toBe('normal');
		expect(getTimerUrgency(300)).toBe('warning');
		expect(getTimerUrgency(60)).toBe('critical');
	});

	it('formats 24h resume window remaining', () => {
		const now = Date.parse('2026-12-12T06:00:00Z');
		expect(formatResumeWindowRemaining('2026-12-12T08:30:00Z', 0, now)).toBe(
			'2 jam 30 menit tersisa'
		);
		expect(formatResumeWindowRemaining('2026-12-12T05:59:00Z', 0, now)).toBe(
			'Waktu lanjut berakhir'
		);
	});

	it('identifies next pending session and inter-session break state', () => {
		const attempt: JlptAttemptState = {
			attempt_id: 'att-1',
			package_id: 'pkg-1',
			package_title: 'Paket N5 #1',
			level: 'N5',
			attempt_number: 1,
			is_first_attempt: true,
			status: 'in_progress',
			server_now: '2026-12-12T06:30:00Z',
			started_at: '2026-12-12T06:00:00Z',
			resume_until: '2026-12-13T06:00:00Z',
			sessions: [
				{
					session_attempt_id: 'sa-1',
					package_session_id: 'ps-1',
					session_code: 'moji_goi',
					title: 'Moji-Goi',
					order_index: 0,
					duration_minutes: 20,
					question_count: 8,
					answered_count: 8,
					status: 'submitted',
					started_at: '2026-12-12T06:00:00Z',
					expires_at: '2026-12-12T06:20:00Z',
					submitted_at: '2026-12-12T06:18:00Z'
				},
				{
					session_attempt_id: 'sa-2',
					package_session_id: 'ps-2',
					session_code: 'bunpou_dokkai',
					title: 'Bunpou & Dokkai',
					order_index: 1,
					duration_minutes: 40,
					question_count: 10,
					answered_count: 0,
					status: 'not_started',
					started_at: null,
					expires_at: null,
					submitted_at: null
				}
			]
		};

		expect(hasCompletedAnySession(attempt)).toBe(true);
		expect(getNextPendingSession(attempt)?.session_attempt_id).toBe('sa-2');
	});

	it('builds answer inputs only for valid integer selections', () => {
		const questions: JlptActiveQuestion[] = [
			{
				question_id: 'q1',
				order_index: 0,
				section: 'moji_goi',
				mondai_type: 'kanji_yomi',
				prompt_text: 'Q1',
				prompt_html: '',
				audio_pause_sec: 10,
				options: [],
				selected_index: null
			},
			{
				question_id: 'q2',
				order_index: 1,
				section: 'moji_goi',
				mondai_type: 'kanji_yomi',
				prompt_text: 'Q2',
				prompt_html: '',
				audio_pause_sec: 10,
				options: [],
				selected_index: null
			}
		];
		const selections = { q1: 2 };
		expect(buildAnswerInputs(questions, selections)).toEqual([
			{ question_id: 'q1', selected_index: 2 }
		]);
		expect(countAnsweredQuestions(questions, selections)).toBe(1);
	});
});
