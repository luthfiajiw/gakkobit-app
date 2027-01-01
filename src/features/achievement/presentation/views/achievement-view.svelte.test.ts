import { expect, it, vi } from 'vitest';
import { page } from 'vitest/browser';
import { flushSync, mount, unmount } from 'svelte';
import Achievement from './achievement-view.svelte';

vi.mock('$dependencies/achievement.dependency', () => ({
	updateAchievementShowcaseUseCase: { exec: vi.fn() }
}));

it('fills the progress bar at the target without hiding the earned amount', async () => {
	const app = mount(Achievement, {
		target: document.body,
		props: {
			items: [
				{
					code: 'first',
					name: 'Pemula',
					category: 'belajar',
					icon: '★',
					description: '',
					current_value: 12,
					targets: [10],
					awards: [],
					is_featured: false,
					available: true
				}
			]
		}
	});
	try {
		flushSync();
		const progress = document.querySelector('[role="progressbar"][aria-label="Progres Pemula"]')!;
		expect(progress.getAttribute('aria-valuenow')).toBe('10');
		expect(progress.getAttribute('aria-valuemax')).toBe('10');
		expect(document.body.textContent).toContain('12 / 10');
		expect(document.body.textContent).not.toContain('Bagikan');
	} finally {
		await unmount(app);
	}
});

it.each([
	{ code: 'lesson_explorer', name: 'Lesson Explorer', targets: [10, 50, 100], files: true },
	{ code: 'weekly_champion', name: 'Weekly Champion', targets: [1], files: false }
])('offers the earned $code as a PNG even without file sharing', async ({ code, name, targets, files }) => {
	const share = vi.fn<(data: ShareData) => Promise<void>>().mockResolvedValue(undefined);
	Object.defineProperties(navigator, {
		share: { configurable: true, value: share },
		canShare: { configurable: true, value: (data: ShareData) => files && !!data.files?.length }
	});
	const tier = targets.length > 1 ? 2 : 1;
	const app = mount(Achievement, {
		target: document.body,
		props: {
			items: [{
				code, name, targets,
				category: 'belajar',
				icon: '',
				description: 'Target tercapai',
				current_value: targets[tier - 1],
				awards: [{ code, tier, earned_at: '2026-01-01', seen: true }],
				is_featured: false,
				available: true
			}]
		}
	});
	try {
		await page.getByRole('button', { name: 'Bagikan' }).click();
		const download = page.getByRole('link', { name: 'Unduh PNG' });
		await expect.element(download).toHaveAttribute('download', `gakkobit-${code}.png`);
		const png = await fetch((download.element() as HTMLAnchorElement).href).then((r) => r.blob());
		expect(png.type).toBe('image/png');
		const image = await createImageBitmap(png);
		expect([image.width, image.height]).toEqual([1000, 1000]);
		image.close();

		await page.getByRole('button', { name: files ? 'Bagikan gambar' : 'Bagikan teks' }).click();
		const [payload] = share.mock.calls[0];
		if (files) {
			expect(payload.title).toBe(`${name} · Silver`);
			expect(await payload.files?.[0].arrayBuffer()).toEqual(await png.arrayBuffer());
		} else {
			expect(payload.text).toBe(`Saya meraih ${name} di Gakkobit. Target tercapai.`);
		}
	} finally {
		await unmount(app);
		Reflect.deleteProperty(navigator, 'share');
		Reflect.deleteProperty(navigator, 'canShare');
	}
});
