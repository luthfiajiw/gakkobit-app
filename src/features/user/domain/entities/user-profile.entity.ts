export interface ProfileSessionSummary {
	id: string;
	client_ip: string;
	user_agent: string;
	created_at: string;
	expires_at: string;
	is_current: boolean;
}

export interface UserProfileData {
	id: string;
	email: string;
	display_name: string;
	avatar_url?: string | null;
	role: 'User' | 'Admin';
	has_password: boolean;
	google_linked: boolean;
	google_email?: string | null;
	timezone: string;
	timezone_manually_set: boolean;
	daily_new_limit: number;
	daily_xp_goal: number;
	email_reminder_enabled: boolean;
	email_reminder_hour: number;
	placement_level?: string | null;
	placement_completed_at?: string | null;
	placement_onboarding_dismissed_at?: string | null;
	sessions: ProfileSessionSummary[];
}

export type DailyXpGoalOption = 10 | 20 | 50 | 100;

export interface UserLearningPreferences {
	timezone: string;
	timezone_manually_set: boolean;
	daily_new_limit: number;
	daily_xp_goal: number;
	email_reminder_enabled: boolean;
	email_reminder_hour: number;
}

export interface UpdatePreferencesPayload {
	timezone?: string;
	manual_timezone?: boolean;
	daily_new_limit?: number;
	daily_xp_goal?: number;
	email_reminder_enabled?: boolean;
	email_reminder_hour?: number;
}

export interface UpdateProfilePayload {
	display_name: string;
	avatar_url?: string | null;
}

export interface ChangePasswordPayload {
	current_password?: string;
	new_password: string;
	confirm_password: string;
}

export interface LinkGooglePayload {
	id_token: string;
	verification_token: string;
}

export interface UnlinkGooglePayload {
	current_password: string;
}

export interface VerifyLinkGoogleCodePayload {
	code: string;
}

export interface VerifyLinkGoogleCodeResult {
	verification_token: string;
}
