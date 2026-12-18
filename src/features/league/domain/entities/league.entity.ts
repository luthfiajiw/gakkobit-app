export interface LeagueEntry {
	rank: number;
	display_name: string;
	username: string | null;
	avatar_url: string | null;
	xp: number;
	zone: 'promotion' | 'stay' | 'demotion';
	is_current_user: boolean;
}
export interface LeagueBoard {
	enabled: boolean;
	tier: string;
	starts_at: string;
	ends_at: string;
	server_time: string;
	entries: LeagueEntry[];
}
export interface LeagueResult {
	starts_at: string;
	tier: string;
	next_tier: string;
	rank: number;
	size: number;
	xp: number;
}
