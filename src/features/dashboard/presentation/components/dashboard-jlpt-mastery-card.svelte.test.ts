import { afterEach, describe, expect, it } from 'vitest';
import { flushSync, mount, unmount } from 'svelte';
import type { SrsStats } from '$features/srs/domain/entities/srs.entity';
import DashboardJlptMasteryCard from './dashboard-jlpt-mastery-card.svelte';
import '../../../../routes/layout.css';

let mounted: ReturnType<typeof mount> | null = null;
let target: HTMLDivElement | null = null;

function renderCard(stats: SrsStats | null) {
	target = document.createElement('div');
	document.body.appendChild(target);
	mounted = mount(DashboardJlptMasteryCard, {
		target,
		props: { stats }
	});
	flushSync();
}

afterEach(() => {
	if (mounted) {
		unmount(mounted);
		mounted = null;
	}
	target?.remove();
	target = null;
});

describe('DashboardJlptMasteryCard', () => {
	it('renders only active levels returned by stats.mastery_by_level without padding inactive levels', () => {
		renderCard({
			mastery_by_level: [
				{
					level_code: 'N5',
					total_vocab: 100,
					enrolled_vocab: 40,
					learning_vocab: 15,
					mastered_vocab: 25
				},
				{
					level_code: 'N3',
					total_vocab: 50,
					enrolled_vocab: 10,
					learning_vocab: 5,
					mastered_vocab: 5
				}
			],
			accuracy_30d: {
				total_reviews: 20,
				correct_reviews: 18,
				accuracy_percent: 90
			}
		});

		const progressBars = Array.from(target?.querySelectorAll('[role="progressbar"]') ?? []).map(
			(el) => el.getAttribute('aria-label')
		);
		expect(progressBars).toEqual(['Penguasaan JLPT N5: 25%', 'Penguasaan JLPT N3: 10%']);
		expect(target?.textContent).toContain('30 / 150 dikuasai');
		expect(target?.textContent).not.toContain('N4');
		expect(target?.textContent).not.toContain('N2');
		expect(target?.textContent).not.toContain('N1');
	});

	it('renders empty status message when no active levels exist', () => {
		renderCard({
			mastery_by_level: [],
			accuracy_30d: {
				total_reviews: 0,
				correct_reviews: 0,
				accuracy_percent: 0
			}
		});

		expect(target?.querySelectorAll('[role="progressbar"]').length).toBe(0);
		expect(target?.querySelector('[role="status"]')?.textContent).toContain(
			'Belum ada level JLPT aktif'
		);
	});
});
