import type {
	ActivityHeatmap,
	ActivityHeatmapEntry
} from '$features/activity/domain/entities/activity.entity';

export type HeatmapIntensity = 0 | 1 | 2 | 3 | 4 | 'frozen';

export interface HeatmapCell {
	date: string | null;
	xp: number;
	eventCount: number;
	frozen: boolean;
	hasBackfill: boolean;
	intensity: HeatmapIntensity;
	formattedDate: string;
}

export interface HeatmapMonthLabel {
	label: string;
	weekIndex: number;
}

export interface HeatmapGrid {
	weeks: HeatmapCell[][];
	monthLabels: HeatmapMonthLabel[];
	totalActiveDays: number;
	totalFrozenDays: number;
	totalXp: number;
}

const MONTH_SHORT_ID = [
	'Jan',
	'Feb',
	'Mar',
	'Apr',
	'Mei',
	'Jun',
	'Jul',
	'Agu',
	'Sep',
	'Okt',
	'Nov',
	'Des'
] as const;

const DAY_MS = 24 * 60 * 60 * 1000;

export function parseUtcDate(isoDate: string): Date | null {
	const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(isoDate.trim());
	if (!match) return null;
	const year = Number(match[1]);
	const month = Number(match[2]);
	const day = Number(match[3]);
	const d = new Date(Date.UTC(year, month - 1, day));
	if (d.getUTCFullYear() !== year || d.getUTCMonth() !== month - 1 || d.getUTCDate() !== day) {
		return null;
	}
	return d;
}

export function formatIsoDateUtc(date: Date): string {
	const y = date.getUTCFullYear();
	const m = String(date.getUTCMonth() + 1).padStart(2, '0');
	const d = String(date.getUTCDate()).padStart(2, '0');
	return `${y}-${m}-${d}`;
}

export function formatIndonesianDateUtc(date: Date): string {
	const d = date.getUTCDate();
	const m = MONTH_SHORT_ID[date.getUTCMonth()];
	const y = date.getUTCFullYear();
	return `${d} ${m} ${y}`;
}

export function getHeatmapIntensity(entry?: ActivityHeatmapEntry): HeatmapIntensity {
	if (!entry) return 0;
	if (entry.frozen) return 'frozen';
	if (entry.xp >= 100) return 4;
	if (entry.xp >= 50) return 3;
	if (entry.xp >= 20) return 2;
	if (entry.xp > 0 || entry.event_count > 0 || entry.has_backfill) return 1;
	return 0;
}

export function formatHeatmapTooltip(cell: HeatmapCell): string {
	if (!cell.date) return '';
	if (cell.frozen) {
		return `${cell.formattedDate} · Diselamatkan Streak Freeze`;
	}
	if (cell.xp > 0) {
		const activitySuffix = cell.eventCount > 0 ? ` (${cell.eventCount} aktivitas)` : '';
		return `${cell.formattedDate} · ${cell.xp} XP${activitySuffix}`;
	}
	if (cell.hasBackfill || cell.eventCount > 0) {
		const countText = cell.eventCount > 0 ? ` (${cell.eventCount} aktivitas)` : '';
		return `${cell.formattedDate} · Aktivitas historis${countText}`;
	}
	return `${cell.formattedDate} · Tidak ada aktivitas`;
}

function emptyPaddingCell(): HeatmapCell {
	return {
		date: null,
		xp: 0,
		eventCount: 0,
		frozen: false,
		hasBackfill: false,
		intensity: 0,
		formattedDate: ''
	};
}

export function buildHeatmapGrid(heatmap: ActivityHeatmap | null): HeatmapGrid {
	if (!heatmap) {
		return { weeks: [], monthLabels: [], totalActiveDays: 0, totalFrozenDays: 0, totalXp: 0 };
	}

	const start = parseUtcDate(heatmap.start_date);
	const end = parseUtcDate(heatmap.end_date);
	if (!start || !end || start.getTime() > end.getTime()) {
		return { weeks: [], monthLabels: [], totalActiveDays: 0, totalFrozenDays: 0, totalXp: 0 };
	}

	const byDate = new Map<string, ActivityHeatmapEntry>();
	for (const entry of heatmap.entries ?? []) {
		byDate.set(entry.date, entry);
	}

	const weeks: HeatmapCell[][] = [];
	const monthLabels: HeatmapMonthLabel[] = [];
	let currentWeek: HeatmapCell[] = [];
	let totalActiveDays = 0;
	let totalFrozenDays = 0;
	let totalXp = 0;

	// Pad leading days before start_date so row 0 = Sunday .. row 6 = Saturday
	const leadingPad = start.getUTCDay();
	for (let i = 0; i < leadingPad; i++) {
		currentWeek.push(emptyPaddingCell());
	}

	let lastLabeledMonth = -1;
	const startMs = start.getTime();
	const endMs = end.getTime();

	for (let ms = startMs; ms <= endMs; ms += DAY_MS) {
		const date = new Date(ms);
		const iso = formatIsoDateUtc(date);
		const entry = byDate.get(iso);
		const intensity = getHeatmapIntensity(entry);
		const weekIndex = weeks.length;

		if (entry) {
			if (entry.frozen) {
				totalFrozenDays += 1;
			} else if (entry.xp > 0 || entry.event_count > 0 || entry.has_backfill) {
				totalActiveDays += 1;
			}
			totalXp += Math.max(0, entry.xp);
		}

		// Label first week of the grid and every week that contains the 1st of a month
		const month = date.getUTCMonth();
		if (date.getUTCDate() === 1 && month !== lastLabeledMonth) {
			// Avoid overlapping label if week 0 already placed a label within 2 columns
			const prev = monthLabels[monthLabels.length - 1];
			if (prev && weekIndex - prev.weekIndex < 2) {
				monthLabels.pop();
			}
			monthLabels.push({ label: MONTH_SHORT_ID[month], weekIndex });
			lastLabeledMonth = month;
		} else if (ms === startMs) {
			monthLabels.push({ label: MONTH_SHORT_ID[month], weekIndex: 0 });
			lastLabeledMonth = month;
		}

		currentWeek.push({
			date: iso,
			xp: entry?.xp ?? 0,
			eventCount: entry?.event_count ?? 0,
			frozen: Boolean(entry?.frozen),
			hasBackfill: Boolean(entry?.has_backfill),
			intensity,
			formattedDate: formatIndonesianDateUtc(date)
		});

		if (currentWeek.length === 7) {
			weeks.push(currentWeek);
			currentWeek = [];
		}
	}

	if (currentWeek.length > 0) {
		while (currentWeek.length < 7) {
			currentWeek.push(emptyPaddingCell());
		}
		weeks.push(currentWeek);
	}

	return {
		weeks,
		monthLabels,
		totalActiveDays,
		totalFrozenDays,
		totalXp
	};
}
