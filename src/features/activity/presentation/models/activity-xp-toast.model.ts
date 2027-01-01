import type { AccountLevel, ActivityAwardSummary } from '../../domain/entities/activity.entity';

export interface XpAward extends ActivityAwardSummary {
	label: string;
	compact: boolean;
}

export interface XpCombo extends XpAward {
	count: number;
	goalJustMet: boolean;
}

export function showXpToast(
	activity: ActivityAwardSummary | null | undefined,
	label = 'Materi selesai',
	mode: 'full' | 'srs' = 'full'
): boolean {
	if (!activity || activity.xp_awarded <= 0 || typeof window === 'undefined') return false;
	const { xp_awarded, today_xp, daily_xp_goal, current_streak } = activity;
	window.dispatchEvent(
		new CustomEvent<XpAward>('activity:xp', {
			detail: {
				xp_awarded,
				today_xp,
				daily_xp_goal,
				current_streak,
				label,
				compact: mode === 'srs'
			}
		})
	);
	return true;
}

export function combineXp(previous: XpCombo | undefined, award: XpAward): XpCombo {
	const { today_xp, daily_xp_goal, xp_awarded } = award;
	return {
		...award,
		count: (previous?.count ?? 0) + 1,
		xp_awarded: (previous?.xp_awarded ?? 0) + xp_awarded,
		goalJustMet:
			previous?.goalJustMet ||
			(daily_xp_goal > 0 && today_xp >= daily_xp_goal && today_xp - xp_awarded < daily_xp_goal)
	};
}

export type LevelProgress = Pick<AccountLevel, 'level' | 'current_xp' | 'required_xp'>;

// Only intermediate animation frames use the level curve (+25 per level).
// The final position and the level-up notification always come from the server.
export function beforeAward(target: LevelProgress, gained: number): LevelProgress {
	let { level, current_xp, required_xp } = target;
	current_xp -= gained;
	while (current_xp < 0 && level > 1) {
		level--;
		required_xp -= 25;
		current_xp += required_xp;
	}
	return { level, current_xp: Math.max(0, current_xp), required_xp };
}

export function levelFrame(
	from: LevelProgress,
	to: LevelProgress,
	fraction: number
): LevelProgress {
	if (fraction >= 1 || from.level > to.level) return to;
	const jumps = to.level - from.level;
	const step = fraction * (jumps + 1);
	const index = Math.floor(step);
	const last = index === jumps;
	const required_xp = last ? to.required_xp : from.required_xp + index * 25;
	const start = index === 0 ? from.current_xp : 0;
	const end = last ? to.current_xp : required_xp;
	// Hold a full bar momentarily before popping the badge and starting at zero.
	const fill = Math.min(1, (step - index) / (last ? 1 : 0.78));
	return { level: from.level + index, current_xp: start + (end - start) * fill, required_xp };
}
