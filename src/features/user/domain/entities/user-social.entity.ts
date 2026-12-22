export interface SocialSettings {
	username: string | null;
	is_public: boolean;
	show_xp: boolean;
	show_streak: boolean;
	show_badges: boolean;
}

export interface PublicProfile {
	username: string;
	display_name: string;
	avatar_url: string | null;
	total_xp: number | null;
	account_level?: import('$features/activity/domain/entities/activity.entity').AccountLevel;
	streak: number | null;
	featured_badges: string[];
}
