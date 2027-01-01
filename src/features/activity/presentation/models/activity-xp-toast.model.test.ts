import { expect, it } from 'vitest';
import { beforeAward, combineXp, levelFrame, type XpAward } from './activity-xp-toast.model';

const award: XpAward = {
	label: 'Review SRS',
	compact: true,
	xp_awarded: 5,
	today_xp: 15,
	daily_xp_goal: 20,
	current_streak: 3
};

it('adds gains, not daily totals, and remembers a goal crossed within a combo', () => {
	const first = combineXp(undefined, award);
	expect(first.goalJustMet).toBe(false);
	const second = combineXp(first, { ...award, xp_awarded: 10, today_xp: 25 });
	expect(second).toMatchObject({ count: 2, xp_awarded: 15, today_xp: 25, goalJustMet: true });
	const later = { ...award, today_xp: 30 };
	expect(combineXp(second, later).goalJustMet).toBe(true);
	expect(combineXp(undefined, later).goalJustMet).toBe(false);
	expect(combineXp(undefined, { ...award, daily_xp_goal: 0 }).goalJustMet).toBe(false);
});

it('shows full bars before rolling over, including a reward ending exactly at a boundary', () => {
	const to = { level: 5, current_xp: 0, required_xp: 150 };
	const from = beforeAward(to, 150);
	expect(from).toEqual({ level: 3, current_xp: 75, required_xp: 100 });
	expect(levelFrame(from, to, 0.3)).toEqual({ ...from, current_xp: 100 });
	expect(levelFrame(from, to, 1 / 3)).toEqual({ level: 4, current_xp: 0, required_xp: 125 });
	expect(levelFrame(from, to, 0.65)).toEqual({ level: 4, current_xp: 125, required_xp: 125 });
	expect(levelFrame(from, to, 1)).toEqual(to);
});
