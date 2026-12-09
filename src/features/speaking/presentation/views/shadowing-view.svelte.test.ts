import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { flushSync, mount, unmount } from 'svelte';
import type { ShadowingItem } from '../../domain/entities/speaking.entity';
import type { PaginationMeta } from '$lib/models/pagination.model';
import ShadowingView from './shadowing-view.svelte';
import '../../../../routes/layout.css';

const gotoMock = vi.hoisted(() => vi.fn());

vi.mock('$app/navigation', () => ({ goto: gotoMock }));
vi.mock('$app/paths', () => ({
	resolve: (path: string) => path.replace('/(protected)', '')
}));
vi.mock('$app/state', () => ({
	page: {
		url: new URL('http://localhost/shadowing')
	}
}));

const sampleItems: ShadowingItem[] = [
	{
		source_type: 'kotoba',
		item_key: 'word:v1',
		level: 'N5',
		japanese: 'おはようございます',
		translation_id: 'Selamat pagi',
		context_title: 'Salam',
		best_overall_score: null,
		attempts_count: 0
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

function renderView(overrides: Partial<Parameters<typeof ShadowingView>[1]> = {}) {
	target = document.createElement('div');
	document.body.appendChild(target);
	mounted = mount(ShadowingView, {
		target,
		props: {
			items: sampleItems,
			meta: defaultMeta,
			quota: null,
			activeLevels: ['N5', 'N4'],
			selectedLevel: 'all',
			selectedSource: 'all',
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

describe('ShadowingView', () => {
	it('renders Semua Level plus only active levels and navigates on click', () => {
		renderView({ activeLevels: ['N5', 'N2'], selectedLevel: 'all' });

		const levelGroup = target?.querySelector('[aria-label="Filter level JLPT"]');
		const levelLabels = Array.from(levelGroup?.querySelectorAll('button') ?? []).map((btn) =>
			btn.textContent?.trim()
		);
		expect(levelLabels).toEqual(['Semua Level', 'N5', 'N2']);

		const n2Button = Array.from(levelGroup?.querySelectorAll('button') ?? []).find(
			(btn) => btn.textContent?.trim() === 'N2'
		);
		n2Button?.click();
		expect(gotoMock).toHaveBeenCalledWith('/shadowing?level=N2', {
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
