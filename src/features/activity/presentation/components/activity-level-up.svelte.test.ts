import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { mount, tick, unmount } from 'svelte';
import Rewards from './activity-rewards.svelte';
import { saveSoundEffects } from '$lib/sound-effects';
import { showXpToast, type LevelProgress } from '../models/activity-xp-toast.model';

const request = vi.hoisted(() => vi.fn());
vi.mock('$dependencies/activity.dependency', () => ({
	getActivityXpSummaryUseCase: { exec: request }
}));
const user = 'xp-hud-test';
const award = { xp_awarded: 25, today_xp: 30, daily_xp_goal: 20, current_streak: 5 };
const summary = (level: number, current_xp: number, required_xp: number) => ({
	account_level: { level, current_xp, required_xp }
});
const hud = () => document.querySelector('aside[aria-label="Hadiah XP"]');
const modal = () => document.querySelector('dialog[open]');
let app: Record<string, unknown>;

beforeEach(() => {
	vi.useFakeTimers();
	request.mockReset();
});

afterEach(async () => {
	await unmount(app);
	vi.useRealTimers();
	vi.restoreAllMocks();
	localStorage.removeItem(`account-level:${user}`);
	localStorage.removeItem(`sound-effects:${user}`);
});

async function render() {
	app = mount(Rewards, { target: document.body, props: { user, paused: false } });
	await tick();
	await vi.advanceTimersByTimeAsync(0);
}

it('finishes the bar, carries XP forward and celebrates the daily goal before opening Golden Gecko', async () => {
	const audio = vi.spyOn(AudioContext.prototype, 'createOscillator');
	request.mockResolvedValueOnce(summary(4, 140, 150)).mockResolvedValue(summary(5, 15, 175));
	await render();
	expect(modal()).toBeNull();
	showXpToast(award);
	await vi.advanceTimersByTimeAsync(200);
	expect(hud()?.textContent).toContain('140 / 150 XP');
	expect(audio).toHaveBeenCalled();
	await vi.advanceTimersByTimeAsync(1200);
	expect(hud()?.textContent).toContain('150 / 150 XP');
	expect(modal()).toBeNull();
	await vi.advanceTimersByTimeAsync(1000);
	expect(hud()?.textContent).toContain('15 / 175 XP');
	expect(hud()?.textContent).toContain('Target harian tercapai!');
	expect(hud()?.textContent).toContain('Streak 5 hari');
	expect(modal()).toBeNull();
	await vi.advanceTimersByTimeAsync(3500);
	expect(hud()).toBeNull();
	expect(modal()?.querySelector('strong')?.textContent).toBe('5');
	const button = modal()!.querySelector('button')!;
	button.click();
	await vi.advanceTimersByTimeAsync(1900);
	expect(button.textContent).toContain('Ketuk untuk melanjutkan');
	button.click();
	await vi.advanceTimersByTimeAsync(300);
	expect(modal()).toBeNull();
});

it('continues an in-flight SRS bar in one muted combo and does not repeat an earlier daily celebration', async () => {
	saveSoundEffects(user, false);
	const audio = vi.spyOn(AudioContext.prototype, 'createOscillator');
	request
		.mockResolvedValueOnce(summary(4, 60, 125))
		.mockResolvedValueOnce(summary(4, 65, 125))
		.mockResolvedValue(summary(4, 75, 125));
	await render();
	showXpToast({ ...award, xp_awarded: 5 }, 'Review SRS', 'srs');
	await vi.advanceTimersByTimeAsync(560);
	const bar = hud()!.querySelector('[role=progressbar]')!;
	const value = Number(bar.getAttribute('aria-valuenow'));
	expect(value).toBeGreaterThan(60);
	expect(value).toBeLessThan(65);
	showXpToast({ ...award, xp_awarded: 10, today_xp: 40 }, 'Review SRS', 'srs');
	await vi.advanceTimersByTimeAsync(50);
	expect(bar.getAttribute('aria-valuenow')).toBe(String(value));
	expect(hud()?.textContent).toContain('Combo ×2');
	expect(hud()?.textContent).toContain('+15 XP');
	await vi.advanceTimersByTimeAsync(950);
	expect(bar.getAttribute('aria-valuenow')).toBe('75');
	expect(hud()?.textContent).toContain('Harian 40/20 XP');
	await vi.advanceTimersByTimeAsync(1300);
	expect(hud()).toBeNull();
	expect(audio).not.toHaveBeenCalled();
});

it('ignores missing or non-positive awards and still shows daily progress without a level', async () => {
	request.mockRejectedValue(new Error('offline'));
	await render();
	showXpToast(null);
	showXpToast(undefined);
	showXpToast({ ...award, xp_awarded: 0 });
	showXpToast({ ...award, xp_awarded: -1 });
	await tick();
	expect(hud()).toBeNull();
	showXpToast({ ...award, daily_xp_goal: 0 });
	await vi.advanceTimersByTimeAsync(2100);
	expect(hud()?.textContent).toContain('Harian 30 XP');
	expect(hud()?.textContent).not.toContain('NaN');
	await vi.advanceTimersByTimeAsync(1800);
	expect(hud()).toBeNull();
});

it('celebrates a multi-level jump once, even with sound disabled and a stale response', async () => {
	saveSoundEffects(user, false);
	const audio = vi.spyOn(AudioContext.prototype, 'createOscillator');
	const late = Promise.withResolvers<{ account_level: LevelProgress }>();
	request
		.mockResolvedValueOnce(summary(3, 75, 100))
		.mockReturnValueOnce(late.promise)
		.mockResolvedValue(summary(5, 0, 150));
	await render();
	showXpToast({ ...award, today_xp: 100 });
	await tick();
	showXpToast({ ...award, xp_awarded: 125, today_xp: 225 });
	await vi.advanceTimersByTimeAsync(100);
	late.resolve(summary(4, 0, 125));
	await vi.advanceTimersByTimeAsync(4800);
	expect(modal()?.querySelector('strong')?.textContent).toBe('5');
	expect(audio).not.toHaveBeenCalled();
	await unmount(app);
	await render();
	expect(modal()).toBeNull();
});

it('returns to normal SRS feedback without replaying a daily goal while exam level-ups are paused', async () => {
	request
		.mockResolvedValueOnce(summary(4, 124, 125))
		.mockResolvedValueOnce(summary(5, 1, 150))
		.mockResolvedValue(summary(5, 3, 150));
	app = mount(Rewards, { target: document.body, props: { user, paused: true } });
	await vi.advanceTimersByTimeAsync(0);
	showXpToast({ ...award, xp_awarded: 2, today_xp: 20 }, 'Review SRS', 'srs');
	await vi.advanceTimersByTimeAsync(1400);
	expect(hud()?.textContent).toContain('Target harian tercapai!');
	showXpToast({ ...award, xp_awarded: 2, today_xp: 22 }, 'Review SRS', 'srs');
	await vi.advanceTimersByTimeAsync(1000);
	expect(hud()?.textContent).toContain('Review SRS');
	expect(hud()?.textContent).toContain('Harian 22/20 XP');
	await vi.advanceTimersByTimeAsync(1250);
	expect(hud()).toBeNull();
	expect(modal()).toBeNull();
});
