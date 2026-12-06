import { HttpError } from '$lib/http/http-error';

export const GRAMMAR_LEVELS = ['N5', 'N4', 'N3', 'N2', 'N1'] as const;
export type GrammarLevel = (typeof GRAMMAR_LEVELS)[number];
export type GrammarAdminStatus = 'all' | 'draft' | 'published';

export interface GrammarFuriganaSegment {
	text: string;
	reading?: string;
}

export interface GrammarTopicSummary {
	id: string;
	title: string;
	description: string;
	level: string;
	order_index: number;
	point_count: number;
	enrolled: boolean;
	enrolled_at: string | null;
	total_cards: number;
	new_cards: number;
	learning_cards: number;
	review_cards: number;
	mastered_cards: number;
	due_cards: number;
}

export interface GrammarPointSummary {
	id: string;
	topic_id: string;
	topic_title: string;
	level: string;
	pattern: string;
	meaning_short: string;
	formula: string[];
	order_index: number;
	example_count: number;
}

export interface GrammarTopicDetail extends GrammarTopicSummary {
	points: GrammarPointSummary[];
	created_at: string;
	updated_at: string;
}

export interface GrammarRelatedPointSummary {
	id: string;
	topic_id: string;
	level: string;
	pattern: string;
	meaning_short: string;
}

export interface GrammarExample {
	id: string;
	japanese: string;
	furigana: GrammarFuriganaSegment[];
	indonesian: string;
	highlight_text: string;
	highlight_start: number | null;
	highlight_end: number | null;
	tokens: string[];
	distractors: string[];
	order_index: number;
}

export interface GrammarPointDetail {
	id: string;
	topic_id: string;
	topic_title: string;
	level: string;
	pattern: string;
	meaning_short: string;
	formula: string[];
	explanation_html: string;
	notes_html: string;
	order_index: number;
	examples: GrammarExample[];
	related_points: GrammarRelatedPointSummary[];
	created_at: string;
	updated_at: string;
}

export interface AdminGrammarTopic {
	id: string;
	title: string;
	description: string;
	level: string;
	level_id: string;
	order_index: number;
	is_published: boolean;
	version: number;
	point_count: number;
	created_at: string;
	updated_at: string;
}

export interface AdminGrammarPointSummary {
	id: string;
	topic_id: string;
	topic_title: string;
	level: string;
	level_id: string;
	pattern: string;
	meaning_short: string;
	formula: string[];
	order_index: number;
	is_published: boolean;
	version: number;
	example_count: number;
	created_at: string;
	updated_at: string;
}

export interface AdminGrammarPointDetail extends AdminGrammarPointSummary {
	explanation_html: string;
	notes_html: string;
	related_point_ids: string[];
	related_points: GrammarRelatedPointSummary[];
	examples: GrammarExample[];
}

export interface GrammarTopicListQuery {
	level?: string;
	search?: string;
}

export interface GrammarPointListQuery {
	level?: string;
	topic_id?: string;
	search?: string;
	page?: number;
	limit?: number;
}

export interface AdminGrammarTopicListQuery {
	level?: string;
	status?: GrammarAdminStatus | string;
	search?: string;
	page?: number;
	limit?: number;
}

export interface AdminGrammarPointListQuery {
	level?: string;
	topic_id?: string;
	status?: GrammarAdminStatus | string;
	search?: string;
	page?: number;
	limit?: number;
}

export interface GrammarTopicPayload {
	title: string;
	description: string;
	level: string;
	level_id?: string;
	order_index: number;
	is_published: boolean;
	version?: number;
}

export interface GrammarExamplePayload {
	japanese: string;
	furigana: GrammarFuriganaSegment[];
	indonesian: string;
	highlight_text: string;
	highlight_start: number | null;
	highlight_end: number | null;
	tokens: string[];
	distractors: string[];
	order_index?: number;
}

export interface GrammarPointPayload {
	topic_id: string;
	level: string;
	level_id?: string;
	pattern: string;
	meaning_short: string;
	formula: string[];
	explanation_html: string;
	notes_html: string;
	related_point_ids: string[];
	order_index: number;
	is_published: boolean;
	version?: number;
	examples: GrammarExamplePayload[];
}

export class GrammarApiError extends HttpError {
	constructor(
		status: number,
		message: string,
		public readonly fieldErrors: Record<string, string> = {}
	) {
		super(status, message);
		this.name = 'GrammarApiError';
	}
}
