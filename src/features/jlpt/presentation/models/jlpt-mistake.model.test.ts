import { describe, expect, it } from 'vitest';
import {
	buildMaterialHref,
	formatAccuracyPct,
	formatMasteryProgress,
	getAccuracyTone
} from './jlpt-mistake.model';

describe('jlpt-mistake.model', () => {
	it('formats mastery progress strings across 0/2, 1/2, and mastered', () => {
		expect(formatMasteryProgress(0, 'active')).toBe('0/2 — perlu benar di 2 hari berbeda');
		expect(formatMasteryProgress(1, 'active')).toBe('1/2 — benar sekali lagi di hari berbeda');
		expect(formatMasteryProgress(2, 'mastered')).toBe('2/2 — Dikuasai');
	});

	it('builds correct student material links for grammar, kanji, and kotoba', () => {
		expect(
			buildMaterialHref({
				material_type: 'grammar_point',
				material_id: 'gp-1',
				title: '～たまま',
				subtitle: '',
				level: 'N4',
				wrong_count: 2,
				srs_source_type: 'grammar_topic',
				srs_source_id: 'gt-1',
				srs_source_title: 'Topic',
				srs_enrolled: false
			})
		).toBe('/bunpou/points/gp-1');

		expect(
			buildMaterialHref({
				material_type: 'kanji',
				material_id: 'k-1',
				title: '日',
				subtitle: '',
				level: 'N5',
				wrong_count: 1,
				srs_source_type: 'kanji_set',
				srs_source_id: 'ks-1',
				srs_source_title: 'Set 1',
				srs_enrolled: true
			})
		).toBe('/kanji/k-1');

		expect(
			buildMaterialHref({
				material_type: 'kotoba',
				material_id: 'v-1',
				title: '学校',
				subtitle: '',
				level: 'N5',
				wrong_count: 1,
				srs_source_type: 'kotoba_topic',
				srs_source_id: 'kt-1',
				srs_source_title: 'Sekolah',
				srs_enrolled: false
			})
		).toBe('/kotoba/kt-1');
	});

	it('classifies accuracy tone and formats percentages', () => {
		expect(getAccuracyTone(55)).toBe('weak');
		expect(getAccuracyTone(72)).toBe('moderate');
		expect(getAccuracyTone(85)).toBe('strong');
		expect(formatAccuracyPct(71.44)).toBe('71.4%');
		expect(formatAccuracyPct(80)).toBe('80%');
	});
});
