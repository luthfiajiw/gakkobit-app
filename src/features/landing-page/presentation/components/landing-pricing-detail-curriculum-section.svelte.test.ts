import { afterEach, describe, expect, it } from 'vitest';
import { flushSync, mount, unmount } from 'svelte';
import type { PricingDetail } from '$features/landing-page/domain/entities/landing-pricing.entity';
import LandingPricingDetailCurriculumSection from './landing-pricing-detail-curriculum-section.svelte';
import '../../../../routes/layout.css';

function makeDetail(
	modules: Array<{ id: string; title: string; estimated_minutes: number; lesson_count: number }>
): PricingDetail {
	return {
		id: 'lvl-n5',
		code: 'N5',
		name: 'JLPT N5',
		price: 49000,
		points: [],
		order_index: 0,
		total_modules: modules.length,
		total_lessons: modules.reduce((sum, item) => sum + item.lesson_count, 0),
		modules: modules.map((item, idx) => ({
			id: item.id,
			slug: item.id,
			title: item.title,
			description: `Deskripsi ${item.title}`,
			estimated_minutes: item.estimated_minutes,
			lesson_count: item.lesson_count,
			order_index: idx,
			lessons: []
		}))
	};
}

let component: ReturnType<typeof mount> | undefined;

afterEach(() => {
	if (component) {
		void unmount(component);
		component = undefined;
	}
	document.body.innerHTML = '';
});

describe('LandingPricingDetailCurriculumSection', () => {
	it('displays exact hours and minutes for modules and total duration without rounding', () => {
		const target = document.createElement('div');
		document.body.appendChild(target);

		component = mount(LandingPricingDetailCurriculumSection, {
			target,
			props: {
				detail: makeDetail([
					{ id: 'm1', title: 'Hiragana', estimated_minutes: 90, lesson_count: 16 },
					{ id: 'm2', title: 'Katakana', estimated_minutes: 45, lesson_count: 10 },
					{ id: 'm3', title: 'Angka', estimated_minutes: 120, lesson_count: 6 },
					{ id: 'm4', title: 'Mandiri', estimated_minutes: 0, lesson_count: 2 }
				])
			}
		});
		flushSync();

		const text = target.textContent ?? '';
		expect(text).toContain('1 jam 30 menit');
		expect(text).toContain('45 menit');
		expect(text).toContain('2 jam');
		expect(text).toContain('Pelajaran Mandiri');
		// Total = 90 + 45 + 120 + 0 = 255 minutes = 4 jam 15 menit
		expect(text).toContain('4 jam 15 menit');
		expect(text).not.toContain('Jam Belajar');
	});
});
