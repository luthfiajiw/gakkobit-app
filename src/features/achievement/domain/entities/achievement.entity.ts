export interface AchievementAward {
	code: string;
	tier: number;
	earned_at: string;
	seen: boolean;
}

export interface Achievement {
	code: string;
	name: string;
	category: string;
	icon: string;
	description: string;
	current_value: number;
	targets: number[];
	awards: AchievementAward[];
	is_featured: boolean;
	available: boolean;
}
