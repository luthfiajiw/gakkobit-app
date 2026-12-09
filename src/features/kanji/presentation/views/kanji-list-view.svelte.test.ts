import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { flushSync, mount, unmount } from 'svelte';
import type { KanjiSummary } from '../../domain/entities/kanji.entity';
import type { PaginationMeta } from '$lib/models/pagination.model';
import KanjiListView from './kanji-list-view.svelte';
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
		url: new URL('http://localhost/kanji?level=N5')
	}
}));

const sampleKanji: KanjiSummary[] = [
	{
		id: 'kanji-1',
		character: '日',
		level: 'N5',
		order_index: 1,
		stroke_count: 4,
		meanings_id: ['matahari', 'hari'],
		onyomi: ['ニチ', 'ジツ'],
		kunyomi: ['ひ', 'か'],
		has_stroke_data: true
	}
];

const defaultMeta: PaginationMeta = {
	page: 1,
	limit: 24,
	total: 1,
	total_pages: 1
};

let mounted: ReturnType<typeof mount> | null = null;
let target: HTMLDivElement | null = null;

function renderView(overrides: Partial<Parameters<typeof KanjiListView>[1]> = {}) {
	target = document.createElement('div');
	document.body.appendChild(target);
	mounted = mount(KanjiListView, {
		target,
		props: {
			items: sampleKanji,
			meta: defaultMeta,
			sets: [],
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

describe('KanjiListView', () => {
	it('renders only active level filter pills and navigates on level click', () => {
		renderView({ activeLevels: ['N5', 'N3'], selectedLevel: 'N5' });

		const levelGroup = target?.querySelector('[aria-label="Filter level JLPT"]');
		const levelLabels = Array.from(levelGroup?.querySelectorAll('button') ?? []).map((btn) =>
			btn.textContent?.trim()
		);
		expect(levelLabels).toEqual(['N5', 'N3']);

		const n3Button = Array.from(levelGroup?.querySelectorAll('button') ?? []).find(
			(btn) => btn.textContent?.trim() === 'N3'
		);
		n3Button?.click();
		expect(gotoMock).toHaveBeenCalledWith('/kanji?level=N3', {
			keepFocus: true,
			noScroll: true
		});
	});

	it('renders unavailable state when no active levels exist', () => {
		renderView({
			items: [],
			sets: [],
			activeLevels: [],
			selectedLevel: null
		});

		expect(target?.querySelector('[aria-label="Filter level JLPT"]')).toBeNull();
		expect(target?.querySelector('[role="status"]')?.textContent).toContain(
			'Belum ada level JLPT aktif'
		);
	});
});
