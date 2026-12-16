import { describe, expect, it } from 'vitest';
import { formatCooldownRemaining, normalizePlacementCtaRoute } from './jlpt-placement.model';

describe('jlpt-placement.model', () => {
	it('formats 7-day cooldown remaining clearly', () => {
		expect(formatCooldownRemaining(0)).toBe('Tersedia sekarang');
		expect(formatCooldownRemaining(604_800)).toBe('7 hari lagi');
		expect(formatCooldownRemaining(86_400 + 7200)).toBe('1 hari 2 jam lagi');
		expect(formatCooldownRemaining(3600 + 1800)).toBe('1 jam 30 menit lagi');
		expect(formatCooldownRemaining(900)).toBe('15 menit lagi');
	});

	it('normalizes backend CTA routes to valid SvelteKit routes', () => {
		expect(normalizePlacementCtaRoute('/grammar', 'bunpou')).toBe('/bunpou');
		expect(normalizePlacementCtaRoute('/reading', 'dokkai')).toBe('/dokkai');
		expect(normalizePlacementCtaRoute('/listening', 'choukai')).toBe('/choukai');
		expect(normalizePlacementCtaRoute('/kotoba', 'moji_goi')).toBe('/kotoba');
		expect(normalizePlacementCtaRoute('', 'kana')).toBe('/courses');
	});
});
