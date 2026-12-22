export interface AccountLevel {
	level: number;
	current_level_min_xp: number;
	next_level_min_xp: number;
	current_xp: number;
	required_xp: number;
	remaining_xp: number;
	progress_percentage: number;
}

export interface ActivityXpSummary {
	account_level?: AccountLevel | null;
	total_xp: number;
	weekly_league_xp: number;
	league_participating: boolean;
}

export interface ActivityTodaySummary {
	local_day: string;
	xp_today: number;
	daily_xp_goal: number;
	goal_met: boolean;
	current_streak: number;
	longest_streak: number;
	freezes_available: number;
	max_freezes: number;
	active_today: boolean;
	streak_at_risk: boolean;
	next_freeze_in_days: number;
}

export interface ActivityHeatmapEntry {
	date: string;
	xp: number;
	event_count: number;
	frozen: boolean;
	has_backfill: boolean;
}

export interface ActivityHeatmap {
	start_date: string;
	end_date: string;
	days: number;
	entries: ActivityHeatmapEntry[];
}

export interface ActivityAwardSummary {
	xp_awarded: number;
	today_xp: number;
	daily_xp_goal: number;
	current_streak: number;
}

export type PracticeCompleteKind =
	'kanji_practice' | 'grammar_practice' | 'reading_complete' | 'speaking_practice';

export interface PracticeCompletePayload {
	kind: PracticeCompleteKind;
	item_id: string;
	completion_id?: string;
	exercise_type?: 'sentence_order' | 'grammar_star';
	attempt_count?: number;
}

export interface PracticeCompleteResult extends ActivityAwardSummary {
	recorded: boolean;
	kind: PracticeCompleteKind;
	item_id: string;
}

export interface KotobaProgress {
	enrolled_cards: number;
	mastered_cards: number;
}

export interface KanjiProgress {
	enrolled_cards: number;
	mastered_cards: number;
	total_published: number;
}

export interface GrammarProgress {
	enrolled_cards: number;
	mastered_cards: number;
	total_published: number;
}

export interface ReadingProgress {
	completed_count: number;
	total_published: number;
}

export interface ListeningProgress {
	completed_sets: number;
	total_published_sets: number;
}

export interface SpeakingProgress {
	practiced_items: number;
	average_best_score: number;
	daily_quota_used: number;
	daily_quota_limit: number;
}

export interface LearningProgress {
	kotoba: KotobaProgress;
	kanji: KanjiProgress;
	grammar: GrammarProgress;
	reading: ReadingProgress;
	listening: ListeningProgress;
	speaking: SpeakingProgress;
}
