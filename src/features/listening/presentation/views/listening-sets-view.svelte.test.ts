import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { flushSync, mount, unmount } from 'svelte';
import type { StudentListeningSetSummary } from '../../domain/entities/listening.entity';
import type { PaginationMeta } from '$lib/models/pagination.model';
import ListeningSetsView from './listening-sets-view.svelte';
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
		url: new URL('http://localhost/choukai')
	}
}));

const sampleItems: StudentListeningSetSummary[] = [
	{
		id: 'set-1',
		title: 'N5 Kadai Rikai',
		description: 'Latihan mendengarkan percakapan.',
		level: 'N5',
		item_type: 'kadai',
		order_index: 1,
		item_count: 5,
		best_score: 80,
		attempts_count: 1,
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

function renderView(overrides: Partial<Parameters<typeof ListeningSetsView>[1]> = {}) {
	target = document.createElement('div');
	document.body.appendChild(target);
	mounted = mount(ListeningSetsView, {
		target,
		props: {
			items: sampleItems,
			meta: defaultMeta,
			activeLevels: ['N5', 'N4'],
			selectedLevel: 'all',
			selectedType: 'all',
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

describe('ListeningSetsView', () => {
	it('renders Semua Level plus only active levels and navigates on click', () => {
		renderView({ activeLevels: ['N5', 'N3'], selectedLevel: 'all' });

		const levelGroup = target?.querySelector('[aria-label="Filter level JLPT"]');
		const levelLabels = Array.from(levelGroup?.querySelectorAll('button') ?? []).map((btn) =>
			btn.textContent?.trim()
		);
		expect(levelLabels).toEqual(['Semua Level', 'N5', 'N3']);

		const n3Button = Array.from(levelGroup?.querySelectorAll('button') ?? []).find(
			(btn) => btn.textContent?.trim() === 'N3'
		);
		n3Button?.click();
		expect(gotoMock).toHaveBeenCalledWith('/choukai?level=N3', {
			keepFocus: true,
			noScroll: true
		});
	});

	it('renders unavailable state when no active levels exist', () => {
		renderView({
			items: [],
			activeLevels: [],
			selectedLevel: 'all'
		});

		expect(target?.querySelector('[aria-label="Filter level JLPT"]')).toBeNull();
		expect(target?.querySelector('[role="status"]')?.textContent).toContain(
			'Belum ada level JLPT aktif'
		);
	});
});
