import { afterEach, describe, expect, it, vi } from 'vitest';
import { flushSync, mount, unmount } from 'svelte';
import LandingCoursesSection from './landing-courses-section.svelte';
import LandingFooterSection from './landing-footer-section.svelte';
import type { PricingPlan } from '$features/landing-page/domain/entities/landing-pricing.entity';
import '../../../../routes/layout.css';

vi.mock('$app/paths', () => ({
	resolve: (path: string, params?: Record<string, string>) =>
		params?.code ? path.replace('[code]', params.code) : path
}));

function makePlan(code: string, order_index: number, tag: string | null = null): PricingPlan {
	return {
		id: `lvl-${code}`,
		code,
		name: `JLPT ${code}`,
		tag,
		description: `Deskripsi ${code}`,
		price: 49000,
		points: [`Materi ${code} A`, `Materi ${code} B`],
		order_index
	};
}

let component: ReturnType<typeof mount> | undefined;

afterEach(() => {
	if (component) {
		unmount(component);
		component = undefined;
	}
	document.body.innerHTML = '';
});

describe('LandingCoursesSection dynamic active levels', () => {
	it('renders only the single active level without hardcoded N5-N1 cards', () => {
		const target = document.createElement('div');
		document.body.appendChild(target);
		component = mount(LandingCoursesSection, {
			target,
			props: {
				scrollTo: vi.fn(),
				plans: [makePlan('N3', 2, 'Menengah')]
			}
		});
		flushSync();

		const text = target.textContent ?? '';
		expect(text).toContain('N3');
		expect(text).toContain('JLPT N3');
		expect(text).toContain('Menengah');
		expect(text).toContain('Materi N3 A');
		expect(text).not.toContain('Pemantapan JLPT N4');
		expect(text).not.toContain('Belajar JLPT N5 Lengkap');
	});

	it('renders 3 and 5 active levels cleanly', () => {
		const target = document.createElement('div');
		document.body.appendChild(target);
		const plans = [
			makePlan('N5', 0, 'Pemula'),
			makePlan('N4', 1),
			makePlan('N3', 2),
			makePlan('N2', 3),
			makePlan('N1', 4)
		];
		component = mount(LandingCoursesSection, {
			target,
			props: { scrollTo: vi.fn(), plans }
		});
		flushSync();

		const text = target.textContent ?? '';
		for (const code of ['N5', 'N4', 'N3', 'N2', 'N1']) {
			expect(text).toContain(`JLPT ${code}`);
		}
	});

	it('renders graceful empty state when no levels are active', () => {
		const target = document.createElement('div');
		document.body.appendChild(target);
		component = mount(LandingCoursesSection, {
			target,
			props: { scrollTo: vi.fn(), plans: [] }
		});
		flushSync();

		expect(target.textContent).toContain('Belum ada level kursus aktif saat ini.');
		expect(target.textContent).not.toContain('Pemantapan JLPT N4');
	});
});

describe('LandingFooterSection dynamic active levels', () => {
	it('renders links only for active levels', () => {
		const target = document.createElement('div');
		document.body.appendChild(target);
		component = mount(LandingFooterSection, {
			target,
			props: {
				scrollTo: vi.fn(),
				plans: [makePlan('N5', 0, 'Pemula Dasar'), makePlan('N3', 2)]
			}
		});
		flushSync();

		const links = Array.from(target.querySelectorAll('a')).map((a) => ({
			href: a.getAttribute('href'),
			text: a.textContent?.trim()
		}));
		expect(links).toContainEqual({ href: '/pricing/n5', text: 'JLPT N5 (Pemula Dasar)' });
		expect(links).toContainEqual({ href: '/pricing/n3', text: 'JLPT N3' });
		expect(target.textContent).not.toContain('JLPT N4');
		expect(target.textContent).not.toContain('JLPT N2');
		expect(target.textContent).not.toContain('JLPT N1');
	});

	it('renders graceful fallback when plans are omitted', () => {
		const target = document.createElement('div');
		document.body.appendChild(target);
		component = mount(LandingFooterSection, {
			target,
			props: { scrollTo: vi.fn() }
		});
		flushSync();

		expect(target.textContent).toContain('Lihat Paket Belajar');
		expect(target.textContent).not.toContain('JLPT N4 (Pemula Lanjutan)');
	});
});
