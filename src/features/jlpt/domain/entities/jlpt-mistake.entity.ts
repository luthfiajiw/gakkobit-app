import type { PaginationMeta, PaginationQueryOptions } from '$lib/models/pagination.model';
import type { SrsSourceType } from '$features/srs/domain/entities/srs.entity';
import type {
	JlptLevel,
	JlptMondaiType,
	JlptNarabekaeSlots,
	JlptScriptTurn,
	JlptSection,
	JlptStudentOption
} from './jlpt.entity';

export const MISTAKE_SOURCE_TYPES = [
	'jlpt_question',
	'lesson_question',
	'listening_item',
	'reading_question',
	'grammar_star'
] as const;
export type MistakeSourceType = (typeof MISTAKE_SOURCE_TYPES)[number];

export const MISTAKE_SOURCE_CONTEXTS = [
	'mock',
	'placement',
	'lesson',
	'choukai',
	'dokkai',
	'bunpou_star'
] as const;
export type MistakeSourceContext = (typeof MISTAKE_SOURCE_CONTEXTS)[number];

export const MISTAKE_STATUSES = ['active', 'mastered', 'archived'] as const;
export type MistakeStatus = (typeof MISTAKE_STATUSES)[number];

export type WeaknessMaterialType = 'grammar_point' | 'kanji' | 'kotoba';

export const MISTAKE_SOURCE_LABELS: Record<MistakeSourceType, string> = {
	jlpt_question: 'Simulasi JLPT',
	lesson_question: 'Kuis Pelajaran',
	listening_item: 'Choukai',
	reading_question: 'Dokkai',
	grammar_star: 'Bunpou ★'
};

export const MISTAKE_STATUS_LABELS: Record<MistakeStatus, string> = {
	active: 'Aktif',
	mastered: 'Dikuasai',
	archived: 'Diarsipkan'
};

// --- Dokkai Server-Verified Check ---

export interface ReadingCheckAnswerInput {
	question_id: string;
	selected_index: number;
}

export interface ReadingCheckResultItem {
	question_id: string;
	selected_index: number;
	is_correct: boolean;
	correct_index: number;
	explanation: string;
}

export interface ReadingCheckResponse {
	reading_id: string;
	total: number;
	correct_count: number;
	results: ReadingCheckResultItem[];
}

// --- Bunpou ★ Server-Verified Check ---

export interface GrammarStarCheckResponse {
	grammar_point_id: string;
	example_id: string;
	is_correct: boolean;
	expected_tokens: string[];
	star_position: number;
	expected_star_token: string;
	japanese: string;
	indonesian: string;
}

// --- Mistake Bank ---

export interface MistakeCounts {
	active: number;
	mastered: number;
	archived: number;
}

export interface MistakeListItem {
	id: string;
	source_type: MistakeSourceType;
	source_context: MistakeSourceContext;
	item_key: string;
	level: string;
	section: string;
	mondai_type: string;
	status: MistakeStatus;
	wrong_count: number;
	consecutive_correct_days: number;
	last_wrong_at: string;
	last_correct_local_day: string | null;
	mastered_at: string | null;
	archived_at: string | null;
	prompt_preview: string;
	source_title: string;
}

export interface MistakeListQuery extends PaginationQueryOptions {
	status?: MistakeStatus | '';
	source_type?: MistakeSourceType | '';
	level?: JlptLevel | '';
	section?: JlptSection | '';
	mondai_type?: JlptMondaiType | '';
}

export interface MistakeListResult {
	counts: MistakeCounts;
	items: MistakeListItem[];
	meta: PaginationMeta;
}

// --- Mistake Review Quiz ---

export interface MistakeReviewOption extends JlptStudentOption {
	option_id?: string;
}

export interface MistakeReviewGrammarStar {
	grammar_point_id: string;
	example_id: string;
	pattern: string;
	meaning_short: string;
	indonesian: string;
	prefix: string;
	suffix: string;
	star_position: number;
	pool_tokens: string[];
}

export interface MistakeReviewItem {
	mistake_id: string;
	source_type: MistakeSourceType;
	source_context: MistakeSourceContext;
	level: string;
	section: string;
	mondai_type: string;
	wrong_count: number;
	consecutive_correct_days: number;
	last_correct_local_day: string | null;
	prompt_text: string;
	prompt_html: string;
	stimulus_title: string;
	stimulus_html: string;
	stimulus_image_url: string;
	audio_url: string;
	image_url: string;
	narabekae_slots: JlptNarabekaeSlots | null;
	options: MistakeReviewOption[];
	grammar_star: MistakeReviewGrammarStar | null;
}

export interface MistakeReviewSession {
	session_id?: string;
	total_active: number;
	items: MistakeReviewItem[];
}

export interface MistakeReviewQuery {
	source_type?: MistakeSourceType | '';
	level?: JlptLevel | '';
	section?: JlptSection | '';
	mondai_type?: JlptMondaiType | '';
	limit?: number;
}

export type MistakeReviewAnswerPayload = (
	{ selected_index: number } | { placed_tokens: string[] }
) & {
	session_id?: string;
};

export interface MistakeReviewSubmitResult {
	mistake_id: string;
	source_type: MistakeSourceType;
	is_correct: boolean;
	correct_index?: number;
	expected_tokens?: string[];
	explanation_html: string;
	audio_script?: JlptScriptTurn[];
	status: MistakeStatus;
	consecutive_correct_days: number;
	graduated: boolean;
	same_day_repeat: boolean;
	xp_awarded: number;
	today_xp: number;
	daily_xp_goal: number;
	current_streak: number;
}

// --- Weakness Analysis ---

export interface WeaknessMondaiStat {
	mondai_type: JlptMondaiType;
	label: string;
	japanese_name: string;
	section: JlptSection;
	total_answers: number;
	correct_answers: number;
	accuracy_pct: number;
	sufficient_data: boolean;
}

export interface WeaknessSectionGroup {
	section: JlptSection;
	mondai: WeaknessMondaiStat[];
}

export interface WeaknessMaterialRecommendation {
	material_type: WeaknessMaterialType;
	material_id: string;
	title: string;
	subtitle: string;
	level: string;
	wrong_count: number;
	srs_source_type: SrsSourceType;
	srs_source_id: string;
	srs_source_title: string;
	srs_enrolled: boolean;
}

export interface WeaknessAnalysisData {
	level: string;
	min_answers_threshold: number;
	total_logged_answers: number;
	overall_accuracy_pct: number;
	sections: WeaknessSectionGroup[];
	weakest_mondai: WeaknessMondaiStat[];
	recommendations: WeaknessMaterialRecommendation[];
}
