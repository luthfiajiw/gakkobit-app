import { afterEach, expect, it, vi } from 'vitest';
import { cdp, page, userEvent } from 'vitest/browser';
import { flushSync, mount, tick, unmount } from 'svelte';
import type { ActivityXpSummary } from '$features/activity/domain/entities/activity.entity';
import Path from './belajar-path-view.svelte';
import type { LearningPath, PathNode } from '../../domain/entities/belajar-path.entity';
import '../../../../routes/layout.css';

const mock = vi.hoisted(() => ({ action: vi.fn(), goto: vi.fn(), invalidate: vi.fn() }));
vi.mock('$app/navigation', () => ({ goto: mock.goto, invalidateAll: mock.invalidate }));
vi.mock('$app/paths', () => ({ resolve: (v: string) => v }));
vi.mock('$dependencies/belajar.dependency', () => ({
	learningPathRepository: { action: mock.action }
}));
const optional: PathNode = {
	id: 'extra',
	title: 'Sapaan',
	type: 'kotoba',
	status: 'in_progress',
	estimated_minutes: 2,
	skipped: false,
	completed_items: 2,
	total_items: 5,
	prerequisite: { type: 'lesson_completed', id: 'lesson', title: 'Salam', is_completed: true }
};
const xp: ActivityXpSummary = {
	total_xp: 25,
	weekly_league_xp: 25,
	league_participating: false,
	account_level: {
		level: 1,
		current_level_min_xp: 0,
		next_level_min_xp: 100,
		current_xp: 25,
		required_xp: 100,
		remaining_xp: 75,
		progress_percentage: 25
	}
};
const summary = {
	total_activities: 2,
	unlocked_activities: 1,
	completed_activities: 0,
	estimated_minutes: 4,
	completion_percentage: 0
};
const path = {
	course_id: 'course',
	courses: [
		{ id: 'course', title: 'Jepang', level: { code: 'N5' } },
		{ id: 'next-course', title: 'Jepang Lanjutan', level: { code: 'N4' } }
	],
	recommended_activity_id: optional.id,
	summary,
	units: [
		{
			module_id: 'module',
			title: 'Modul satu',
			order_index: 1,
			summary,
			activities: [
				optional,
				{
					...optional,
					id: 'locked',
					title: 'Berhitung',
					status: 'locked',
					prerequisite: {
						type: 'module_completed',
						id: 'module',
						title: 'Modul satu',
						is_completed: false
					}
				}
			]
		}
	]
} as LearningPath;
let app: ReturnType<typeof mount>;
afterEach(async () => {
	if (app) await unmount(app);
	vi.clearAllMocks();
});
function render(
	learningPath = path,
	target = document.body,
	xpSummary: ActivityXpSummary | null = null
) {
	app = mount(Path, {
		target,
		props: { path: learningPath, xp: xpSummary, today: null, due: 0, celebrate: false }
	});
	flushSync();
}
it.each([
	[0, '2/5 item'],
	[2, '2/5 item · 2 menit']
])('renders the dialog metadata for a %i-minute estimate', async (minutes, metadata) => {
	const [unit] = path.units;
	render({
		...path,
		units: [{ ...unit, activities: [{ ...optional, estimated_minutes: minutes }] }]
	});

	await page.getByRole('button', { name: /Kotoba: Sapaan/ }).click();
	await expect.element(page.getByRole('dialog').getByText(metadata, { exact: true })).toBeVisible();
});
it('only renders practice nodes and allows skipping', async () => {
	render();
	expect(document.querySelectorAll('ol button')).toHaveLength(2);
	expect(document.querySelector('ol')?.textContent).not.toContain('Salam');
	const active = document.querySelector<HTMLButtonElement>('button[aria-current=step]')!;
	expect(active.textContent).toContain('2/5');
	active.click();
	await tick();
	const skip = [...document.querySelectorAll('dialog button')].find((el) =>
		el.textContent?.includes('Lewati')
	) as HTMLButtonElement;
	skip.click();
	await tick();
	expect(mock.action).toHaveBeenCalledWith('extra', 'skip');
});
it('shows a prerequisite for a locked activity and never starts it', async () => {
	render();
	document.querySelector<HTMLButtonElement>('button[aria-label*="Berhitung"]')!.click();
	await tick();
	expect(document.querySelector('dialog[open]')?.textContent).toContain(
		'Selesaikan modul Modul satu'
	);
	expect(document.querySelector('dialog[open] a')?.getAttribute('href')).toBe(
		'/courses/course/lessons?module=module'
	);
	expect(mock.action).not.toHaveBeenCalled();
});
it('keeps the current course when dismissed and navigates when another course is chosen', async () => {
	render();
	const picker = page.getByRole('combobox', { name: 'Pilih kursus' });
	const options = page.getByRole('listbox');

	await expect.element(picker).toHaveTextContent('N5 · Jepang');
	await picker.click();
	await expect.element(options).toBeVisible();
	await userEvent.keyboard('{Escape}');
	await expect.element(options).not.toBeInTheDocument();
	await expect.element(picker).toHaveTextContent('N5 · Jepang');
	expect(mock.goto).not.toHaveBeenCalled();

	await picker.click();
	await options.getByRole('option', { name: 'N4 · Jepang Lanjutan' }).click();
	expect(mock.goto).toHaveBeenCalledWith('/belajar?course=next-course');
});
it.each([
	{ width: 360, motion: 'no-preference' },
	{ width: 1200, motion: 'reduce' }
])('keeps sticky banners spaced and aligned at $width px', async ({ width, motion }) => {
	const viewport = { width: innerWidth, height: innerHeight };
	const session = cdp();
	const scrollport = document.createElement('div');
	scrollport.setAttribute('data-app-scroll', '');
	scrollport.style.cssText = 'position: fixed; inset: 48px 0 0; overflow-y: auto';
	document.body.append(scrollport);
	try {
		await page.viewport(width, 740);
		await session.send('Emulation.setEmulatedMedia', {
			features: [{ name: 'prefers-reduced-motion', value: motion }]
		});
		render(
			{
				...path,
				recommended_activity_id: null,
				units: ['Modul pertama', 'Modul berikutnya'].map((title, index) => ({
					...path.units[0],
					module_id: `module-${index}`,
					title,
					activities: Array.from({ length: 6 }, (_, i) => ({
						...optional,
						id: `practice-${index}-${i}`
					}))
				}))
			},
			scrollport,
			xp
		);

		const header = scrollport.querySelector<HTMLElement>('.path-header')!;
		const practiceLink = header.querySelector('a')!;
		const levelCard = scrollport
			.querySelector('aside [aria-label="Progres level akun"]')!
			.closest('[data-slot="card"]')!;
		const [firstUnit, secondUnit] = scrollport.querySelectorAll('.module');
		const first = firstUnit.querySelector('.banner')!;
		const second = secondUnit.querySelector('.banner')!;
		const edge = scrollport.getBoundingClientRect().top;
		const gutter = 16;
		const top = (el: Element) => el.getBoundingClientRect().top - edge;
		const bottom = (el: Element) => el.getBoundingClientRect().bottom - edge;
		const scrollTo = (position: number) => {
			const { promise, resolve } = Promise.withResolvers<void>();
			scrollport.addEventListener('scroll', () => resolve(), { once: true });
			scrollport.scrollTop = position;
			return promise;
		};

		for (const element of [header, first]) {
			expect(parseFloat(getComputedStyle(element).transitionDuration) > 0).toBe(
				motion === 'no-preference'
			);
		}
		const initialLinkTop = top(practiceLink);
		if (width === 1200) expect(initialLinkTop).toBeCloseTo(top(levelCard), 0);
		await scrollTo(12);
		await expect.poll(() => top(practiceLink)).toBeCloseTo(initialLinkTop - 12, 0);

		await scrollTo(scrollport.scrollTop + top(firstUnit) + 64);
		await expect.poll(() => bottom(header)).toBeCloseTo(0, 0);
		await expect.poll(() => top(first)).toBeCloseTo(gutter, 0);
		if (width === 1200) expect(top(levelCard)).toBeCloseTo(top(first), 0);

		const secondStart = scrollport.scrollTop + top(secondUnit);
		// Scroll positions use whole pixels, but the responsive heading can have fractional height.
		const beforeSecond = Math.round(secondStart) - 36;
		await scrollTo(beforeSecond);
		await expect.poll(() => top(second)).toBeCloseTo(secondStart - beforeSecond, 0);
		await expect.poll(() => bottom(first)).toBeCloseTo(top(second), 0);

		await scrollTo(secondStart + 100);
		await expect.poll(() => top(second)).toBeCloseTo(gutter, 0);
		if (width === 1200) expect(top(levelCard)).toBeCloseTo(top(second), 0);
		expect(bottom(first)).toBeLessThan(0);

		await scrollTo(scrollport.scrollTop - 20);
		await expect.poll(() => top(practiceLink)).toBeCloseTo(gutter, 0);
		if (width === 1200) expect(top(practiceLink)).toBeCloseTo(top(levelCard), 0);
		await expect.poll(() => top(second) - bottom(header)).toBeCloseTo(gutter, 0);

		await page.getByRole('combobox', { name: 'Pilih kursus' }).click();
		await page.getByRole('option', { name: 'N4 · Jepang Lanjutan' }).click();
		expect(mock.goto).toHaveBeenCalledWith('/belajar?course=next-course');
		expect(scrollport.scrollTop).toBeGreaterThan(secondStart);
	} finally {
		scrollport.remove();
		await session.send('Emulation.setEmulatedMedia', { features: [] });
		await page.viewport(viewport.width, viewport.height);
	}
});
it('shows bounded progress with contextual fills and keeps the earned XP visible', () => {
	app = mount(Path, {
		target: document.body,
		props: {
			path: {
				...path,
				units: [
					...path.units,
					{
						...path.units[0],
						module_id: 'empty',
						title: 'Modul kosong',
						activities: [],
						summary: { ...summary, total_activities: 0, unlocked_activities: 0 }
					}
				]
			},
			xp,
			today: {
				local_day: '2026-01-01',
				xp_today: 25,
				daily_xp_goal: 20,
				goal_met: true,
				current_streak: 1,
				longest_streak: 1,
				freezes_available: 0,
				max_freezes: 0,
				active_today: true,
				streak_at_risk: false,
				next_freeze_in_days: 0
			},
			due: 0,
			celebrate: false
		}
	});
	flushSync();

	function progress(label: string, value: string, max: string) {
		const track = document.querySelector(`[role="progressbar"][aria-label="${label}"]`)!;
		expect(track.getAttribute('aria-valuenow')).toBe(value);
		expect(track.getAttribute('aria-valuemax')).toBe(max);
		const indicator = track.querySelector('[data-slot="progress-indicator"]')!;
		const fillRatio = () => {
			const bounds = track.getBoundingClientRect();
			const fill = indicator.getBoundingClientRect();
			return (
				Math.max(0, Math.min(bounds.right, fill.right) - Math.max(bounds.left, fill.left)) /
				bounds.width
			);
		};
		return { indicator, fillRatio };
	}

	const unit = progress('Progres latihan Modul satu', '0', '2');
	const empty = progress('Progres latihan Modul kosong', '0', '1');
	const level = progress('Progres level akun', '25', '100');
	const goal = progress('Target XP harian', '20', '20');
	expect(document.body.textContent).toContain('25/20 XP');
	expect(empty.fillRatio()).toBeCloseTo(0);
	expect(level.fillRatio()).toBeCloseTo(0.25);
	expect(goal.fillRatio()).toBeCloseTo(1);
	expect(getComputedStyle(unit.indicator).backgroundColor).toBe('rgb(255, 255, 255)');

	const orange = document.createElement('div');
	orange.className = 'bg-orange-500';
	document.body.append(orange);
	try {
		expect(getComputedStyle(goal.indicator).backgroundColor).toBe(
			getComputedStyle(orange).backgroundColor
		);
	} finally {
		orange.remove();
	}
});
