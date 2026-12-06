import { afterEach, describe, expect, it, vi } from 'vitest';
import { flushSync, mount, unmount } from 'svelte';
import DashboardModuleProgressCard from './dashboard-module-progress-card.svelte';
import '../../../../routes/layout.css';

vi.mock('$app/paths', () => ({
	resolve: (path: string) => path.replace(/^\/\(protected\)/, '')
}));

let mounted: ReturnType<typeof mount> | null = null;
let target: HTMLDivElement | null = null;

afterEach(() => {
	if (mounted) {
		unmount(mounted);
		mounted = null;
	}
	target?.remove();
	target = null;
});

describe('DashboardModuleProgressCard', () => {
	it('renders progress cards and links for all 6 modules', () => {
		target = document.createElement('div');
		document.body.appendChild(target);
		mounted = mount(DashboardModuleProgressCard, {
			target,
			props: {
				progress: {
					kotoba: { enrolled_cards: 40, mastered_cards: 12 },
					kanji: { enrolled_cards: 20, mastered_cards: 5, total_published: 80 },
					grammar: { enrolled_cards: 15, mastered_cards: 4, total_published: 30 },
					reading: { completed_count: 3, total_published: 10 },
					listening: { completed_sets: 2, total_published_sets: 8 },
					speaking: {
						practiced_items: 14,
						average_best_score: 84.2,
						daily_quota_used: 3,
						daily_quota_limit: 50
					}
				}
			}
		});
		flushSync();

		const text = target.textContent ?? '';
		expect(text).toContain('Progres Modul');
		expect(text).toContain('12 dikuasai');
		expect(text).toContain('20 / 80 kanji di SRS');
		expect(text).toContain('15 / 30 pola di SRS');
		expect(text).toContain('3 / 10 bacaan selesai');
		expect(text).toContain('2 / 8 set');
		expect(text).toContain('14 kalimat');
		expect(text).toContain('Rata-rata 84%');

		for (const href of ['/kotoba', '/kanji', '/bunpou', '/dokkai', '/choukai', '/shadowing']) {
			expect(target.querySelector(`a[href="${href}"]`)).not.toBeNull();
		}
	});
});
