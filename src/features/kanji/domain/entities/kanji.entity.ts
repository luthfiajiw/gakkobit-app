import { HttpError } from '$lib/http/http-error';
import type { StrokeGuideData } from '$lib/stroke/stroke-evaluator';

export const KANJI_LEVELS = ['N5', 'N4', 'N3', 'N2', 'N1'] as const;
export type KanjiLevel = (typeof KANJI_LEVELS)[number];
export type KanjiAdminStatus = 'all' | 'draft' | 'published';

export interface KanjiFuriganaSegment {
	text: string;
	reading?: string;
}

export interface KanjiRadical {
	id: number;
	character: string;
	name_id: string;
	stroke_count: number;
	created_at?: string;
	updated_at?: string;
}

export interface KanjiKotobaExample {
	vocabulary_id: string;
	topic_id: string;
	topic_title: string;
	kanji: string;
	hiragana: string;
	furigana: KanjiFuriganaSegment[];
	romaji: string;
	translation: string;
	level: string;
}

export interface KanjiManualExample {
	id: string;
	word: string;
	reading: string;
	furigana: KanjiFuriganaSegment[];
	meaning_id: string;
	order_index: number;
}

export interface KanjiManualExampleInput {
	word: string;
	reading: string;
	furigana: KanjiFuriganaSegment[];
	meaning_id: string;
	order_index?: number;
}

export interface KanjiSummary {
	id: string;
	character: string;
	level: string;
	order_index: number;
	meanings_id: string[];
	onyomi: string[];
	kunyomi: string[];
	stroke_count: number;
	radical?: KanjiRadical | null;
	frequency?: number | null;
	has_stroke_data: boolean;
}

export interface KanjiDetail extends KanjiSummary {
	stroke_data?: StrokeGuideData | null;
	kotoba_examples: KanjiKotobaExample[];
	manual_examples: KanjiManualExample[];
	created_at: string;
	updated_at: string;
}

export interface AdminKanjiSummary {
	id: string;
	character: string;
	level: string;
	level_id?: string | null;
	order_index: number;
	meanings_id: string[];
	meanings_en: string[];
	onyomi: string[];
	kunyomi: string[];
	stroke_count: number;
	radical?: KanjiRadical | null;
	frequency?: number | null;
	has_stroke_data: boolean;
	source_version: string;
	is_published: boolean;
	version: number;
	created_at: string;
	updated_at: string;
}

export interface AdminKanjiDetail extends AdminKanjiSummary {
	stroke_data?: StrokeGuideData | null;
	kotoba_examples: KanjiKotobaExample[];
	manual_examples: KanjiManualExample[];
}

export interface KanjiSetPreviewItem {
	id: string;
	character: string;
	meanings_id: string[];
}

export interface KanjiSet {
	set_id: string;
	level: string;
	set_number: number;
	title: string;
	kanji_count: number;
	kanji_preview: KanjiSetPreviewItem[];
	enrolled: boolean;
	enrolled_at: string | null;
	total_cards: number;
	new_cards: number;
	learning_cards: number;
	review_cards: number;
	mastered_cards: number;
	due_cards: number;
}

export interface KanjiListQuery {
	level?: string;
	search?: string;
	page?: number;
	limit?: number;
}

export interface AdminKanjiListQuery extends KanjiListQuery {
	status?: KanjiAdminStatus | string;
}

export interface UpdateKanjiPayload {
	level: string;
	level_id?: string;
	order_index: number;
	meanings_id: string[];
	onyomi: string[];
	kunyomi: string[];
	radical_id?: number;
	frequency?: number;
	is_published: boolean;
	version: number;
	manual_examples: KanjiManualExampleInput[];
}

export interface UpdateKanjiRadicalPayload {
	name_id: string;
}

export class KanjiApiError extends HttpError {
	constructor(
		status: number,
		message: string,
		public readonly fieldErrors: Record<string, string> = {}
	) {
		super(status, message);
		this.name = 'KanjiApiError';
	}
}
