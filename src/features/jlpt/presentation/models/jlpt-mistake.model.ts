import type {
	MistakeStatus,
	WeaknessMaterialRecommendation
} from '../../domain/entities/jlpt-mistake.entity';

export function formatMasteryProgress(
	consecutiveCorrectDays: number,
	status: MistakeStatus
): string {
	if (status === 'mastered' || consecutiveCorrectDays >= 2) {
		return '2/2 — Dikuasai';
	}
	if (consecutiveCorrectDays === 1) {
		return '1/2 — benar sekali lagi di hari berbeda';
	}
	return '0/2 — perlu benar di 2 hari berbeda';
}

export function buildMaterialHref(rec: WeaknessMaterialRecommendation): string {
	switch (rec.material_type) {
		case 'grammar_point':
			return `/bunpou/points/${encodeURIComponent(rec.material_id)}`;
		case 'kanji':
			return `/kanji/${encodeURIComponent(rec.material_id)}`;
		case 'kotoba':
			return rec.srs_source_id ? `/kotoba/${encodeURIComponent(rec.srs_source_id)}` : '/kotoba';
	}
}

export function getAccuracyTone(accuracyPct: number): 'weak' | 'moderate' | 'strong' {
	if (accuracyPct < 60) return 'weak';
	if (accuracyPct < 80) return 'moderate';
	return 'strong';
}

export function formatAccuracyPct(accuracyPct: number): string {
	if (!Number.isFinite(accuracyPct)) return '0%';
	const rounded = Math.round(accuracyPct * 10) / 10;
	return Number.isInteger(rounded) ? `${rounded}%` : `${rounded.toFixed(1)}%`;
}
