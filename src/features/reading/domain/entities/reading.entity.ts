import { HttpError } from '$lib/http/http-error';

export const READING_LEVELS = ['N5', 'N4', 'N3', 'N2', 'N1'] as const;
export type ReadingLevel = (typeof READING_LEVELS)[number];
export type ReadingAdminStatus = 'all' | 'draft' | 'published';

export interface ReadingToken {
	surface: string;
	reading?: string;
	base: string;
	pos: string;
	gloss_id: string;
	vocabulary_id?: string;
}

export interface ReadingSentence {
	text: string;
	tokens: ReadingToken[];
}

export interface ReadingParagraph {
	index: number;
	sentences: ReadingSentence[];
}

export interface ReadingAnnotation {
	paragraphs: ReadingParagraph[];
}

export interface ReadingTokenOverride {
	paragraph: number;
	sentence: number;
	token: number;
	reading?: string;
	gloss_id?: string;
}

export interface ReadingQuestionOption {
	label: string;
}

export interface ReadingQuestion {
	id: string;
	prompt_text: string;
	options: ReadingQuestionOption[];
	correct_index: number;
	explanation: string;
	order_index: number;
}

export interface ReadingSummary {
	id: string;
	title: string;
	level: string;
	order_index: number;
	char_count: number;
	paragraph_count: number;
	question_count: number;
	completed_ever: boolean;
	completed_today: boolean;
}

export interface ReadingDetail {
	id: string;
	title: string;
	level: string;
	order_index: number;
	body_raw: string;
	char_count: number;
	annotation: ReadingAnnotation;
	translations: string[];
	questions: ReadingQuestion[];
	completed_ever: boolean;
	completed_today: boolean;
	created_at: string;
	updated_at: string;
}

export interface AdminReadingSummary {
	id: string;
	title: string;
	level: string;
	level_id: string;
	order_index: number;
	char_count: number;
	paragraph_count: number;
	question_count: number;
	is_published: boolean;
	version: number;
	created_at: string;
	updated_at: string;
}

export interface AdminReadingDetail extends AdminReadingSummary {
	body_raw: string;
	annotation: ReadingAnnotation;
	token_overrides: ReadingTokenOverride[];
	translations: string[];
	questions: ReadingQuestion[];
}

export interface ReadingPreviewPayload {
	body_raw: string;
	token_overrides?: ReadingTokenOverride[];
}

export interface ReadingPreviewResult {
	annotation: ReadingAnnotation;
	token_overrides: ReadingTokenOverride[];
	char_count: number;
	paragraph_count: number;
}

export interface ReadingQuestionPayload {
	prompt_text: string;
	options: ReadingQuestionOption[];
	correct_index: number;
	explanation: string;
	order_index?: number;
}

export interface ReadingPayload {
	title: string;
	level: string;
	level_id?: string;
	order_index: number;
	body_raw: string;
	translations: string[];
	token_overrides?: ReadingTokenOverride[];
	questions: ReadingQuestionPayload[];
	is_published: boolean;
	version?: number;
}

export interface ReadingListQuery {
	level?: string;
	search?: string;
	page?: number;
	limit?: number;
}

export interface AdminReadingListQuery extends ReadingListQuery {
	status?: ReadingAdminStatus | string;
}

export class ReadingApiError extends HttpError {
	constructor(
		status: number,
		message: string,
		public readonly fieldErrors: Record<string, string> = {}
	) {
		super(status, message);
		this.name = 'ReadingApiError';
	}
}
