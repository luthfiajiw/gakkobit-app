import { expect, it, vi } from 'vitest';
import { flushSync, mount, unmount } from 'svelte';
import Achievement from './achievement-view.svelte';

vi.mock('../../data/repositories/achievement.repository.impl', () => ({
	achievementRepository: { showcase: vi.fn() }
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
	} finally {
		await unmount(app);
	}
});
