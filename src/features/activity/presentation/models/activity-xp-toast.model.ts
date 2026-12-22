import { toast } from 'svelte-sonner';
import type { ActivityAwardSummary } from '../../domain/entities/activity.entity';

export interface XpToastContent {
	title: string;
	description: string;
	goalJustMet: boolean;
}

export const XP_TOAST_DURATION_MS = 3000;

/**
 * Formats title and description for an XP award toast, distinguishing when the daily goal was just met.
 */
export function buildXpToastContent(
	activity: ActivityAwardSummary | null | undefined,
	label = 'Materi selesai'
): XpToastContent | null {
	if (!activity || activity.xp_awarded <= 0) return null;

	const title = `+${activity.xp_awarded} XP · ${label}`;
	const goalJustMet =
		activity.daily_xp_goal > 0 &&
		activity.today_xp >= activity.daily_xp_goal &&
		activity.today_xp - activity.xp_awarded < activity.daily_xp_goal;

	if (goalJustMet) {
		const streakSuffix =
			activity.current_streak > 0 ? ` 🔥 Streak ${activity.current_streak} hari` : '';
		return {
			title,
			description: `Target harian tercapai!${streakSuffix}`,
			goalJustMet: true
		};
	}

	const description =
		activity.daily_xp_goal > 0
			? `Hari ini ${activity.today_xp}/${activity.daily_xp_goal} XP`
			: `Hari ini ${activity.today_xp} XP`;

	return {
		title,
		description,
		goalJustMet: false
	};
}

/**
 * Displays a brief success toast when XP was awarded for an activity.
 */
export function showXpToast(
	activity: ActivityAwardSummary | null | undefined,
	label = 'Materi selesai'
): boolean {
	const content = buildXpToastContent(activity, label);
	if (!content) return false;
	if (typeof window !== 'undefined') window.dispatchEvent(new Event('activity:xp'));

	toast.success(content.title, {
		description: content.description,
		duration: XP_TOAST_DURATION_MS
	});
	return true;
}
