import { beforeEach, describe, expect, it, vi } from 'vitest';

const mockToastSuccess = vi.hoisted(() => vi.fn());

vi.mock('svelte-sonner', () => ({
	toast: {
		success: mockToastSuccess
	}
}));

import {
	XP_TOAST_DURATION_MS,
	buildXpToastContent,
	showXpToast
} from './activity-xp-toast.model';

describe('activity-xp-toast.model', () => {
	beforeEach(() => {
		mockToastSuccess.mockReset();
	});

	it('returns null and does not trigger toast when activity is missing or xp_awarded <= 0', () => {
		expect(buildXpToastContent(undefined)).toBeNull();
		expect(buildXpToastContent(null)).toBeNull();
		expect(
			buildXpToastContent({
				xp_awarded: 0,
				today_xp: 20,
				daily_xp_goal: 50,
				current_streak: 2
			})
		).toBeNull();
		expect(
			buildXpToastContent({
				xp_awarded: -5,
				today_xp: 20,
				daily_xp_goal: 50,
				current_streak: 2
			})
		).toBeNull();

		expect(showXpToast(undefined)).toBe(false);
		expect(showXpToast(null)).toBe(false);
		expect(
			showXpToast({
				xp_awarded: 0,
				today_xp: 20,
				daily_xp_goal: 50,
				current_streak: 2
			})
		).toBe(false);
		expect(mockToastSuccess).not.toHaveBeenCalled();
	});

	it('formats normal progress below the daily goal', () => {
		expect(
			buildXpToastContent({
				xp_awarded: 10,
				today_xp: 30,
				daily_xp_goal: 50,
				current_streak: 3
			})
		).toEqual({
			title: '+10 XP · Materi selesai',
			description: 'Hari ini 30/50 XP',
			goalJustMet: false
		});

		expect(
			buildXpToastContent(
				{
					xp_awarded: 10,
					today_xp: 30,
					daily_xp_goal: 0,
					current_streak: 1
				},
				'Latihan'
			)
		).toEqual({
			title: '+10 XP · Latihan',
			description: 'Hari ini 30 XP',
			goalJustMet: false
		});
	});

	it('celebrates when the daily goal is just met or crossed', () => {
		expect(
			buildXpToastContent({
				xp_awarded: 10,
				today_xp: 20,
				daily_xp_goal: 20,
				current_streak: 4
			})
		).toEqual({
			title: '+10 XP · Materi selesai',
			description: 'Target harian tercapai! 🔥 Streak 4 hari',
			goalJustMet: true
		});

		expect(
			buildXpToastContent({
				xp_awarded: 20,
				today_xp: 25,
				daily_xp_goal: 20,
				current_streak: 4
			})
		).toEqual({
			title: '+20 XP · Materi selesai',
			description: 'Target harian tercapai! 🔥 Streak 4 hari',
			goalJustMet: true
		});

		expect(
			buildXpToastContent({
				xp_awarded: 10,
				today_xp: 20,
				daily_xp_goal: 20,
				current_streak: 0
			})
		).toEqual({
			title: '+10 XP · Materi selesai',
			description: 'Target harian tercapai!',
			goalJustMet: true
		});
	});

	it('uses normal progress format when the daily goal was already met previously', () => {
		expect(
			buildXpToastContent({
				xp_awarded: 10,
				today_xp: 40,
				daily_xp_goal: 20,
				current_streak: 4
			})
		).toEqual({
			title: '+10 XP · Materi selesai',
			description: 'Hari ini 40/20 XP',
			goalJustMet: false
		});
	});

	it('calls toast.success with title, description, and 3000ms duration', () => {
		const shown = showXpToast(
			{
				xp_awarded: 20,
				today_xp: 20,
				daily_xp_goal: 20,
				current_streak: 5
			},
			'Materi selesai'
		);

		expect(shown).toBe(true);
		expect(mockToastSuccess).toHaveBeenCalledTimes(1);
		expect(mockToastSuccess).toHaveBeenCalledWith('+20 XP · Materi selesai', {
			description: 'Target harian tercapai! 🔥 Streak 5 hari',
			duration: XP_TOAST_DURATION_MS
		});
		expect(XP_TOAST_DURATION_MS).toBe(3000);
	});
});
