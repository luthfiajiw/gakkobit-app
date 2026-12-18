import { HttpError } from '$lib/http/http-error';
import type { PaginationQueryOptions } from '$lib/models/pagination.model';

export const SPEAKING_LEVELS = ['N5', 'N4', 'N3', 'N2', 'N1'] as const;
export type SpeakingLevel = (typeof SPEAKING_LEVELS)[number];

export const SPEAKING_SOURCE_TYPES = ['kotoba', 'grammar', 'reading', 'listening'] as const;
export type SpeakingSourceType = (typeof SPEAKING_SOURCE_TYPES)[number];

export const SPEAKING_SOURCE_LABELS: Record<SpeakingSourceType, string> = {
	kotoba: 'Kotoba',
	grammar: 'Bunpou',
	reading: 'Dokkai',
	listening: 'Choukai'
};

export interface SpeakingFurigana {
	text: string;
	reading?: string;
}

export interface SpeakingQuotaInfo {
	daily_limit: number;
	used_today: number;
	remaining: number;
	max_duration_seconds: number;
	local_day: string;
}

export interface SpeakingAssessmentTokenData {
	token: string;
	region: string;
	expires_at: string;
	quota: SpeakingQuotaInfo;
}

export interface RecordSpeakingResultPayload {
	result_id?: string;
	source_type: SpeakingSourceType;
	item_key: string;
	level?: string;
	reference_text: string;
	duration_ms: number;
	overall_score: number;
	accuracy_score: number;
	fluency_score: number;
	completeness_score: number;
}

export interface RecordSpeakingResultData {
	source_type: SpeakingSourceType;
	item_key: string;
	overall_score: number;
	best_overall_score: number;
	best_accuracy_score: number;
	best_fluency_score: number;
	best_completeness_score: number;
	is_new_best: boolean;
	attempts_count: number;
	quota: SpeakingQuotaInfo;
	xp_awarded: number;
	today_xp: number;
	daily_xp_goal: number;
	current_streak: number;
}

export interface ShadowingItem {
	source_type: SpeakingSourceType;
	item_key: string;
	level: string;
	japanese: string;
	furigana?: SpeakingFurigana[];
	reading?: string;
	translation_id: string;
	context_title: string;
	audio_url?: string;
	best_overall_score: number | null;
	attempts_count: number;
}

export interface ShadowingListQuery extends PaginationQueryOptions {
	level?: string;
	source?: string;
}

export class SpeakingApiError extends HttpError {
	constructor(
		status: number,
		message: string,
		public readonly fieldErrors: Record<string, string> = {}
	) {
		super(status, message);
		this.name = 'SpeakingApiError';
	}
}

export function isSpeakingLevel(value: string | null | undefined): value is SpeakingLevel {
	return Boolean(value && (SPEAKING_LEVELS as readonly string[]).includes(value));
}

export function isSpeakingSourceType(
	value: string | null | undefined
): value is SpeakingSourceType {
	return Boolean(value && (SPEAKING_SOURCE_TYPES as readonly string[]).includes(value));
}

export function kotobaWordItemKey(vocabId: string): string {
	return `word:${vocabId}`;
}

export function kotobaExampleItemKey(vocabId: string): string {
	return `example:${vocabId}`;
}

export function grammarExampleItemKey(exampleId: string): string {
	return `example:${exampleId}`;
}

export function readingSentenceItemKey(
	readingId: string,
	paragraphIdx: number,
	sentenceIdx: number
): string {
	return `sentence:${readingId}:${paragraphIdx}:${sentenceIdx}`;
}

export function listeningTurnItemKey(itemId: string, turnIdx: number): string {
	return `turn:${itemId}:${turnIdx}`;
}
