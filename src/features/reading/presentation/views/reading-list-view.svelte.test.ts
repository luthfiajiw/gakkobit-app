import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { flushSync, mount, unmount } from 'svelte';
import type { ReadingSummary } from '../../domain/entities/reading.entity';
import type { PaginationMeta } from '$lib/models/pagination.model';
import ReadingListView from './reading-list-view.svelte';
import '../../../../routes/layout.css';

const gotoMock = vi.hoisted(() => vi.fn());

vi.mock('$app/navigation', () => ({ goto: gotoMock }));
vi.mock('$app/paths', () => ({
	resolve: (path: string, params?: Record<string, string>) => {
		if (params?.id) return path.replace('/(protected)', '').replace('[id]', params.id);
		return path;
	}
}));
vi.mock('$app/state', () => ({
	page: {
		url: new URL('http://localhost/dokkai?level=N5')
	}
}));

const sampleItems: ReadingSummary[] = [
	{
		id: 'reading-1',
		title: 'Kehidupan Sekolah',
		level: 'N5',
		order_index: 1,
		char_count: 120,
		paragraph_count: 2,
		question_count: 3,
		completed_ever: false,
		completed_today: false
	}
];

const defaultMeta: PaginationMeta = {
	page: 1,
	limit: 12,
	total: 1,
	total_pages: 1
};

let mounted: ReturnType<typeof mount> | null = null;
let target: HTMLDivElement | null = null;

function renderView(overrides: Partial<Parameters<typeof ReadingListView>[1]> = {}) {
	target = document.createElement('div');
	document.body.appendChild(target);
	mounted = mount(ReadingListView, {
		target,
		props: {
			items: sampleItems,
			meta: defaultMeta,
			activeLevels: ['N5', 'N4'],
			selectedLevel: 'N5',
			initialSearch: '',
			loadError: null,
			...overrides
		}
	});
	flushSync();
}

beforeEach(() => {
	gotoMock.mockReset();
});

afterEach(() => {
	if (mounted) {
		unmount(mounted);
		mounted = null;
	}
	target?.remove();
	target = null;
});

describe('ReadingListView', () => {
	it('renders only active level filter pills and navigates on level click', () => {
		renderView({ activeLevels: ['N5', 'N2'], selectedLevel: 'N5' });

		const levelGroup = target?.querySelector('[aria-label="Filter level JLPT"]');
		const levelLabels = Array.from(levelGroup?.querySelectorAll('button') ?? []).map((btn) =>
			btn.textContent?.trim()
		);
		expect(levelLabels).toEqual(['N5', 'N2']);

		const n2Button = Array.from(levelGroup?.querySelectorAll('button') ?? []).find(
			(btn) => btn.textContent?.trim() === 'N2'
		);
		n2Button?.click();
		expect(gotoMock).toHaveBeenCalledWith('/dokkai?level=N2', {
			keepFocus: true,
			noScroll: true
		});
	});

	it('renders unavailable state when no active levels exist', () => {
		renderView({
			items: [],
			activeLevels: [],
			selectedLevel: null
		});

		expect(target?.querySelector('[aria-label="Filter level JLPT"]')).toBeNull();
		expect(target?.querySelector('[role="status"]')?.textContent).toContain(
			'Belum ada level JLPT aktif'
		);
	});
});
