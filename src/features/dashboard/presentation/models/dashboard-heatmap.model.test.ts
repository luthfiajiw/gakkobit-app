import { describe, expect, it } from 'vitest';
import type { ActivityHeatmap } from '$features/activity/domain/entities/activity.entity';
import {
	buildHeatmapGrid,
	formatHeatmapTooltip,
	getHeatmapIntensity
} from './dashboard-heatmap.model';

describe('dashboard-heatmap.model', () => {
	it('maps XP, backfill, and frozen flags to expected intensity levels', () => {
		expect(getHeatmapIntensity(undefined)).toBe(0);
		expect(
			getHeatmapIntensity({
				date: '2026-11-01',
				xp: 0,
				event_count: 0,
				frozen: false,
				has_backfill: false
			})
		).toBe(0);
		expect(
			getHeatmapIntensity({
				date: '2026-11-02',
				xp: 0,
				event_count: 1,
				frozen: false,
				has_backfill: true
			})
		).toBe(1);
		expect(
			getHeatmapIntensity({
				date: '2026-11-03',
				xp: 12,
				event_count: 3,
				frozen: false,
				has_backfill: false
			})
		).toBe(1);
		expect(
			getHeatmapIntensity({
				date: '2026-11-04',
				xp: 20,
				event_count: 4,
				frozen: false,
				has_backfill: false
			})
		).toBe(2);
		expect(
			getHeatmapIntensity({
				date: '2026-11-05',
				xp: 55,
				event_count: 10,
				frozen: false,
				has_backfill: false
			})
		).toBe(3);
		expect(
			getHeatmapIntensity({
				date: '2026-11-06',
				xp: 120,
				event_count: 20,
				frozen: false,
				has_backfill: false
			})
		).toBe(4);
		expect(
			getHeatmapIntensity({
				date: '2026-11-07',
				xp: 0,
				event_count: 0,
				frozen: true,
				has_backfill: false
			})
		).toBe('frozen');
	});

	it('builds an aligned 365-day Sunday-to-Saturday week grid with accurate totals', () => {
		const heatmap: ActivityHeatmap = {
			start_date: '2025-12-01', // Monday (UTCDay = 1)
			end_date: '2026-11-30', // Monday (UTCDay = 1)
			days: 365,
			entries: [
				{ date: '2025-12-01', xp: 0, event_count: 1, frozen: false, has_backfill: true },
				{ date: '2026-11-28', xp: 0, event_count: 0, frozen: true, has_backfill: false },
				{ date: '2026-11-29', xp: 25, event_count: 5, frozen: false, has_backfill: false },
				{ date: '2026-11-30', xp: 105, event_count: 18, frozen: false, has_backfill: false }
			]
		};

		const grid = buildHeatmapGrid(heatmap);

		// Leading Sunday padding for Monday start_date
		expect(grid.weeks[0][0].date).toBeNull();
		expect(grid.weeks[0][1].date).toBe('2025-12-01');
		expect(grid.weeks[0][1].intensity).toBe(1);

		const populatedCells = grid.weeks.flat().filter((cell) => cell.date !== null);
		expect(populatedCells).toHaveLength(365);
		expect(populatedCells[populatedCells.length - 1].date).toBe('2026-11-30');
		expect(populatedCells[populatedCells.length - 1].intensity).toBe(4);

		// Every week column has 7 rows
		expect(grid.weeks.every((week) => week.length === 7)).toBe(true);
		expect(grid.totalActiveDays).toBe(3);
		expect(grid.totalFrozenDays).toBe(1);
		expect(grid.totalXp).toBe(130);
		expect(grid.monthLabels.length).toBeGreaterThanOrEqual(11);
		expect(grid.monthLabels[0].label).toBe('Des');
	});

	it('formats Indonesian tooltips for active, backfill, frozen, and empty days', () => {
		expect(
			formatHeatmapTooltip({
				date: '2026-11-28',
				xp: 0,
				eventCount: 0,
				frozen: true,
				hasBackfill: false,
				intensity: 'frozen',
				formattedDate: '28 Nov 2026'
			})
		).toBe('28 Nov 2026 · Diselamatkan Streak Freeze');

		expect(
			formatHeatmapTooltip({
				date: '2026-11-29',
				xp: 40,
				eventCount: 7,
				frozen: false,
				hasBackfill: false,
				intensity: 2,
				formattedDate: '29 Nov 2026'
			})
		).toBe('29 Nov 2026 · 40 XP (7 aktivitas)');

		expect(
			formatHeatmapTooltip({
				date: '2025-12-01',
				xp: 0,
				eventCount: 2,
				frozen: false,
				hasBackfill: true,
				intensity: 1,
				formattedDate: '1 Des 2025'
			})
		).toBe('1 Des 2025 · Aktivitas historis (2 aktivitas)');

		expect(
			formatHeatmapTooltip({
				date: '2026-11-20',
				xp: 0,
				eventCount: 0,
				frozen: false,
				hasBackfill: false,
				intensity: 0,
				formattedDate: '20 Nov 2026'
			})
		).toBe('20 Nov 2026 · Tidak ada aktivitas');
	});

	it('returns an empty grid safely when heatmap is null or invalid', () => {
		expect(buildHeatmapGrid(null).weeks).toEqual([]);
		expect(
			buildHeatmapGrid({
				start_date: '2026-12-01',
				end_date: '2026-11-01',
				days: 1,
				entries: []
			}).weeks
		).toEqual([]);
	});
});
