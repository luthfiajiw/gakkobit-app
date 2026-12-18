export interface LeagueAdminMember {
	user_id: string;
	display_name: string;
	tier: number;
	group_id: number;
	xp: number;
	withdrawn: boolean;
	flagged: boolean;
}
