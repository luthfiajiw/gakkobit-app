import { describe, expect, it, vi } from 'vitest';
import { HttpError } from '$lib/http/http-error';
import { ActivitySource } from './activity.source';

function sourceWith(response: Response) {
	const fetch = vi.fn<typeof globalThis.fetch>().mockResolvedValue(response);
	return { source: new ActivitySource(fetch), fetch };
}

describe('ActivitySource', () => {
	it('fetches today activity summary from GET /api/v1/activity/today', async () => {
		const mockToday = {
			local_day: '2026-11-30',
			xp_today: 15,
			daily_xp_goal: 20,
			goal_met: false,
			current_streak: 4,
			longest_streak: 12,
			freezes_available: 1,
			max_freezes: 2,
			active_today: true,
			streak_at_risk: false,
			next_freeze_in_days: 3
		};
		const { source, fetch } = sourceWith(Response.json({ success: true, data: mockToday }));

		const result = await source.getToday();

		expect(result).toEqual(mockToday);
		expect(fetch).toHaveBeenCalledWith('/api/v1/activity/today', expect.any(Object));
	});

	it('throws HttpError when API fails', async () => {
		const { source } = sourceWith(
			Response.json({ success: false, message: 'Unauthorized' }, { status: 401 })
		);

		await expect(source.getToday()).rejects.toThrow(HttpError);
	});

	it('fetches 365-day activity heatmap from GET /api/v1/activity/heatmap?days=365', async () => {
		const mockHeatmap = {
			start_date: '2025-12-01',
			end_date: '2026-11-30',
			days: 365,
			entries: [
				{
					date: '2026-11-29',
					xp: 0,
					event_count: 0,
					frozen: true,
					has_backfill: false
				},
				{
					date: '2026-11-30',
					xp: 35,
					event_count: 6,
					frozen: false,
					has_backfill: false
				}
			]
		};
		const { source, fetch } = sourceWith(Response.json({ success: true, data: mockHeatmap }));

		const result = await source.getHeatmap();

		expect(result).toEqual(mockHeatmap);
		expect(fetch).toHaveBeenCalledWith('/api/v1/activity/heatmap?days=365', expect.any(Object));
	});

	it('clamps custom days query into [1, 365]', async () => {
		const mockHeatmap = {
			start_date: '2026-11-01',
			end_date: '2026-11-30',
			days: 30,
			entries: []
		};
		const { source, fetch } = sourceWith(Response.json({ success: true, data: mockHeatmap }));

		await source.getHeatmap(999);
		expect(fetch).toHaveBeenCalledWith('/api/v1/activity/heatmap?days=365', expect.any(Object));

		await source.getHeatmap(0);
		expect(fetch).toHaveBeenCalledWith('/api/v1/activity/heatmap?days=1', expect.any(Object));
	});
});
