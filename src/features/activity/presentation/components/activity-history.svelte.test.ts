import { mount, unmount } from 'svelte';
import { expect, it, vi } from 'vitest';
import type { ActivityHistoryPage } from '../../domain/entities/activity-history.entity';
import ActivityHistory from './activity-history.svelte';

const { getHistory } = vi.hoisted(() => ({ getHistory: vi.fn() }));
vi.mock('$dependencies/activity.dependency', () => ({ activityRepository: { getHistory } }));
vi.mock('$app/paths', () => ({ resolve: (path: string) => path }));
vi.mock('$app/navigation', () => ({ goto: vi.fn(), invalidateAll: vi.fn() }));
vi.mock('$app/state', () => ({ page: { url: new URL('http://localhost/profile?tab=history') } }));

it('shows a zero score and loads matched review cards with the group snapshot', async () => {
	const occurred_at = '2026-12-17T18:00:00Z';
	const query = new URLSearchParams({ search: '食' }).toString();
	const initial: ActivityHistoryPage = {
		timezone: 'Asia/Jakarta',
		history_may_be_incomplete: true,
		pagination: { limit: 20, has_more: false },
		items: [
			{
				id: 'srs:kanji:2026-12-18',
				kind: 'srs_reviewed',
				title: 'Review Kanji',
				level: null,
				occurred_at,
				local_date: '2026-12-18',
				is_backfilled: false,
				metadata: { unique_cards: 1, review_count: 2 },
				action: {
					type: 'expand_reviews',
					target: 'kanji',
					target_id: '2026-12-18',
					as_of: occurred_at
				}
			},
			{
				id: 'listening:test',
				kind: 'listening_submitted',
				title: 'Di Stasiun',
				level: 'N5',
				occurred_at,
				local_date: '2026-12-18',
				is_backfilled: false,
				metadata: { score_percent: 0, correct_count: 0, total_items: 10 },
				action: { type: 'open_material', target: 'listening_set', target_id: 'set-1' }
			}
		]
	};
	getHistory.mockResolvedValueOnce({
		...initial,
		items: [
			{
				...initial.items[0],
				id: 'review-id',
				title: '食',
				metadata: { rating: 3, is_match: true, meaning: 'Makan' }
			}
		]
	} satisfies ActivityHistoryPage);

	const target = document.createElement('div');
	document.body.append(target);
	const view = mount(ActivityHistory, { target, props: { initial, query } });
	try {
		expect(target.querySelector('h3')?.textContent).toContain('18 Desember 2026');
		expect(target.textContent).toContain('0/10 benar · 0%');
		expect(target.querySelector('a[href="/choukai/set-1"]')).not.toBeNull();
		expect(target.textContent).toContain('1 kartu · 2 ulasan');
		expect(getHistory).not.toHaveBeenCalled();
		target.querySelector('summary')?.click();
		await vi.waitFor(() => expect(target.querySelector('mark')?.textContent).toBe('食'));
		expect(getHistory).toHaveBeenCalledWith(
			new URLSearchParams({
				date: '2026-12-18',
				item_type: 'kanji',
				search: '食',
				as_of: occurred_at
			}),
			true
		);
	} finally {
		await unmount(view);
		target.remove();
	}
});
