export type SrsRating = 1 | 2 | 3 | 4;
export type SrsCardState = 0 | 1 | 2 | 3;

export interface SrsSummary {
	due_count: number;
	new_available_count: number;
	new_introduced_today: number;
	daily_new_limit: number;
	enrolled_topics_count: number;
	total_cards: number;
}

export interface SrsPreviewInterval {
	label: string;
	seconds: number;
}

export interface SrsPreviewIntervals {
	again: SrsPreviewInterval;
	hard: SrsPreviewInterval;
	good: SrsPreviewInterval;
	easy: SrsPreviewInterval;
}

export interface SrsFuriganaSegment {
	text: string;
	reading?: string;
}

export interface SrsExample {
	japanese: string;
	indonesian: string;
}

export interface SrsSessionCard {
	vocabulary_id: string;
	topic_id: string;
	topic_title: string;
	level: string;
	is_new: boolean;
	state: SrsCardState | number;
	kanji: string;
	hiragana: string;
	furigana: SrsFuriganaSegment[];
	romaji: string;
	translation: string;
	example: SrsExample;
	type: string;
	audio_url: string | null;
	due_at: string;
	preview_intervals: SrsPreviewIntervals;
}

export interface SrsSession {
	cards: SrsSessionCard[];
	due_remaining: number;
	new_remaining: number;
	session_total: number;
}

export interface SubmitSrsReviewPayload {
	vocabulary_id: string;
	rating: SrsRating;
	duration_ms: number;
	idempotency_key: string;
}

export interface SubmitSrsReviewResult {
	vocabulary_id: string;
	rating: SrsRating;
	state: SrsCardState | number;
	stability: number;
	difficulty: number;
	scheduled_days: number;
	next_due_at: string;
	requeue_in_session: boolean;
	xp_awarded: number;
	today_xp: number;
	daily_xp_goal: number;
	current_streak: number;
}

export interface SrsTopicEnrollmentStatus {
	topic_id: string;
	enrolled: boolean;
	enrolled_at: string | null;
	total_cards: number;
	new_cards: number;
	learning_cards: number;
	review_cards: number;
	mastered_cards: number;
	due_cards: number;
}

export interface SrsJlptMasteryLevel {
	level_code: string;
	total_vocab: number;
	enrolled_vocab: number;
	learning_vocab: number;
	mastered_vocab: number;
}

export interface SrsAccuracy30d {
	total_reviews: number;
	correct_reviews: number;
	accuracy_percent: number;
}

export interface SrsStats {
	mastery_by_level: SrsJlptMasteryLevel[];
	accuracy_30d: SrsAccuracy30d;
}
