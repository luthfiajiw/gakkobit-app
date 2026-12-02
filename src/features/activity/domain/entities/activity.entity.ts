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
