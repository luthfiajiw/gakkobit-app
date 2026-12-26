import { afterEach, describe, expect, it, vi } from 'vitest';
import { flushSync, mount, unmount } from 'svelte';
import LandingPageView from '../views/landing-page-view.svelte';
import type { PricingPlan } from '$features/landing-page/domain/entities/landing-pricing.entity';
import '../../../../routes/layout.css';

const { pricing, levels } = vi.hoisted(() => ({
	pricing: vi.fn<() => Promise<PricingPlan[]>>().mockResolvedValue([]),
	levels: vi.fn<() => Promise<PricingPlan[]>>().mockResolvedValue([])
}));

vi.mock('$dependencies/landing-page.dependency', () => ({
	getPricingPlansUseCase: { exec: pricing }
}));
vi.mock('$dependencies/course.dependency', () => ({ getPublicLevelsUseCase: { exec: levels } }));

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

let component: Record<string, unknown>;

async function renderPlans(plans: PricingPlan[]) {
	pricing.mockResolvedValueOnce(plans);
	component = mount(LandingPageView, { target: document.body, props: { data: {} } });
	flushSync();
	await vi.waitFor(() => expect(document.querySelector('#harga[aria-busy]')).toBeNull());
}

afterEach(async () => {
	await unmount(component);
	vi.clearAllMocks();
});

describe('Landing page active levels', () => {
	it('sends returning students to the dashboard instead of registration', () => {
		const user = {
			id: '1',
			email: 'student@example.com',
			display_name: 'Rin',
			role: 'User' as const
		};
		component = mount(LandingPageView, {
			target: document.body,
			props: { data: { user } }
		});
		flushSync();
		expect(document.querySelectorAll('main a[href="/dashboard"]')).toHaveLength(2);
		expect(document.querySelector('a[href="/register"], a[href="/signin"]')).toBeNull();
		expect(document.querySelector('a[href="/profile"]')?.getAttribute('aria-label')).toContain(
			'Rin'
		);
	});
	it('keeps registration available while pricing loads and fills in the same destination', async () => {
		const { promise, resolve } = Promise.withResolvers<PricingPlan[]>();
		pricing.mockReturnValueOnce(promise);
		component = mount(LandingPageView, { target: document.body, props: { data: {} } });
		flushSync();
		const start = document.querySelector('main a[href="/register"]');
		expect(start).not.toBeNull();
		expect(document.querySelector('#harga')?.getAttribute('aria-busy')).toBe('true');
		resolve([makePlan('N3', 2, 'Menengah')]);
		await vi.waitFor(() =>
			expect(document.querySelector('#harga h3')?.textContent).toBe('JLPT N3')
		);
		expect(document.querySelector('main a[href="/register"]')).toBe(start);
		expect(levels).not.toHaveBeenCalled();
		const section = document.querySelector('#harga');
		expect(section?.textContent).toContain('Menengah');
		expect(section?.textContent).toContain('Materi N3 A');
		expect(section?.textContent).toContain('49.000');
		expect(section?.querySelectorAll('article')).toHaveLength(1);
		expect(section?.querySelector('a')?.getAttribute('href')).toBe('/pricing/n3');
	});

	it.each([3, 5])('keeps all %i active levels in order', async (count) => {
		const plans = ['N5', 'N4', 'N3', 'N2', 'N1']
			.slice(0, count)
			.map((code, i) => makePlan(code, i));
		await renderPlans(plans);
		expect(Array.from(document.querySelectorAll('#harga h3'), (h) => h.textContent)).toEqual(
			plans.map((plan) => plan.name)
		);
	});

	it('links only to active levels from the footer', async () => {
		await renderPlans([makePlan('N5', 0, 'Pemula Dasar'), makePlan('N3', 2)]);
		const links = Array.from(document.querySelectorAll('footer a[href^="/pricing/"]'), (a) => ({
			href: a.getAttribute('href'),
			text: a.textContent?.trim()
		}));
		expect(links).toEqual([
			{ href: '/pricing/n5', text: 'JLPT N5 (Pemula Dasar)' },
			{ href: '/pricing/n3', text: 'JLPT N3' }
		]);
	});

	it('shows public levels if the pricing request fails', async () => {
		pricing.mockRejectedValueOnce(new Error('Unavailable'));
		levels.mockResolvedValueOnce([makePlan('N4', 1)]);
		component = mount(LandingPageView, { target: document.body, props: { data: {} } });
		await vi.waitFor(() =>
			expect(document.querySelector('#harga h3')?.textContent).toBe('JLPT N4')
		);
		expect(document.querySelector('footer a[href="/pricing/n4"]')).not.toBeNull();
	});

	it('hides package links when no package is available', async () => {
		await renderPlans([]);
		expect(document.querySelector('#harga, a[href$="#harga"], a[href^="/pricing/"]')).toBeNull();
		expect(document.querySelector('main a[href="/register"]')).not.toBeNull();
	});
});
