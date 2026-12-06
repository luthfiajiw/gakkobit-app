import {
	SPEAKING_SOURCE_LABELS,
	SPEAKING_SOURCE_TYPES,
	type SpeakingSourceType
} from '../../domain/entities/speaking.entity';

export type SpeakingSourceFilter = 'all' | SpeakingSourceType;

export interface SpeakingSourceFilterOption {
	value: SpeakingSourceFilter;
	label: string;
}

export const SPEAKING_SOURCE_FILTER_OPTIONS: readonly SpeakingSourceFilterOption[] = [
	{ value: 'all', label: 'Semua Sumber' },
	...SPEAKING_SOURCE_TYPES.map((value) => ({
		value,
		label: SPEAKING_SOURCE_LABELS[value]
	}))
];

export function formatSpeakingScore(score: number | null | undefined): string {
	if (score === null || score === undefined || !Number.isFinite(score)) return '—';
	const rounded = Math.round(score);
	return `${rounded}`;
}

export function scoreBadgeTone(score: number): string {
	if (score >= 85) {
		return 'border-emerald-200 bg-emerald-50 text-emerald-800 dark:border-emerald-900 dark:bg-emerald-950/40 dark:text-emerald-300';
	}
	if (score >= 65) {
		return 'border-amber-200 bg-amber-50 text-amber-800 dark:border-amber-900 dark:bg-amber-950/40 dark:text-amber-300';
	}
	return 'border-rose-200 bg-rose-50 text-rose-800 dark:border-rose-900 dark:bg-rose-950/40 dark:text-rose-300';
}

export function scoreStatusLabel(score: number): string {
	if (score >= 85) return 'Sangat baik';
	if (score >= 65) return 'Cukup baik';
	return 'Perlu latihan lagi';
}

export function wordErrorLabel(errorType: string): string {
	switch (errorType) {
		case 'Mispronunciation':
			return 'Pelafalan kurang tepat';
		case 'Omission':
			return 'Terlewat';
		case 'Insertion':
			return 'Kata tambahan';
		default:
			return 'Tepat';
	}
}
