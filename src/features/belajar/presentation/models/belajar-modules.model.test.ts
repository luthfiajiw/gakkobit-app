import { describe, expect, it } from 'vitest';
import { BELAJAR_MODULES, isBelajarModuleActive } from './belajar-modules.model';

describe('belajar-modules.model', () => {
	it('exposes the six Japanese learning hub modules in order', () => {
		expect(BELAJAR_MODULES.map((module) => module.id)).toEqual([
			'kotoba',
			'kanji',
			'bunpou',
			'dokkai',
			'choukai',
			'shadowing'
		]);
	});

	it('marks all 6 Belajar modules as active in Fase 5 with expected routes', () => {
		for (const [id, href] of [
			['kotoba', '/kotoba'],
			['kanji', '/kanji'],
			['bunpou', '/bunpou'],
			['dokkai', '/dokkai'],
			['choukai', '/choukai'],
			['shadowing', '/shadowing']
		] as const) {
			const mod = BELAJAR_MODULES.find((module) => module.id === id);
			expect(mod?.href).toBe(href);
			expect(mod?.status).toBe('active');
			expect(mod && isBelajarModuleActive(mod)).toBe(true);
		}
	});

	it('has no remaining coming_soon modules after Fase 5', () => {
		const upcoming = BELAJAR_MODULES.filter((module) => !isBelajarModuleActive(module));
		expect(upcoming).toHaveLength(0);
	});
});
