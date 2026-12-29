import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { page } from '$app/state';
import { flushSync, mount, unmount } from 'svelte';
import type { KotobaTopic } from '$features/kotoba/domain/entities/kotoba.entity';
import type { PaginationMeta } from '$lib/models/pagination.model';
import { KOTOBA_LIST_SEARCH_STORAGE_KEY } from '../models/kotoba-navigation.model';
import KotobaView from './kotoba-view.svelte';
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
		url: new URL('http://localhost/kotoba?level=N5')
	}
}));

const sampleTopics: KotobaTopic[] = [
	{
		id: 'topic-1',
		level: 'N5',
		title: 'Sekolah',
		description: 'Kosakata seputar lingkungan sekolah dan kegiatan belajar.',
		category: 'Dasar',
		vocabularyCount: 42,
		exerciseCount: 0,
		createdAt: 1700000000000
	},
	{
		id: 'topic-2',
		level: 'N5',
		title: 'Keluarga',
		description: 'Kosakata tentang anggota keluarga dan hubungan keluarga.',
		category: 'Populer',
		vocabularyCount: 28,
		exerciseCount: 5,
		createdAt: 1700000000001
	}
];

const defaultMeta: PaginationMeta = {
	page: 1,
	limit: 12,
	total: 2,
	total_pages: 1
};

let mounted: ReturnType<typeof mount> | null = null;
let target: HTMLDivElement | null = null;

function renderView(overrides: Partial<Parameters<typeof KotobaView>[1]> = {}) {
	target = document.createElement('div');
	document.body.appendChild(target);
	mounted = mount(KotobaView, {
		target,
		props: {
			topics: sampleTopics,
			meta: defaultMeta,
			activeLevels: ['N5', 'N4'],
			selectedLevel: 'N5',
			selectedCategory: 'all',
			selectedSort: 'newest',
			initialSearch: '',
			loadError: null,
			...overrides
		}
	});
	flushSync();
}

beforeEach(() => {
	gotoMock.mockReset();
	window.sessionStorage.clear();
});

afterEach(() => {
	if (mounted) {
		unmount(mounted);
		mounted = null;
	}
	target?.remove();
	target = null;
});

describe('KotobaView', () => {
	it('returns to the same practice library when opened from Latihan Saya', () => {
		page.url.searchParams.set('practiceCourse', 'course-1');
		try {
			renderView();
			const back = target?.querySelector('a[aria-label="Kembali ke Latihan Saya"]');
			expect(back?.getAttribute('href')).toBe('/belajar?course=course-1&tab=latihan');
			expect(target?.querySelector('a[href="/kotoba/topic-1?practiceCourse=course-1"]')).not.toBeNull();
		} finally {
			page.url.searchParams.delete('practiceCourse');
		}
	});

	it('renders unified module header, SRS link, and topic cards', () => {
		renderView();

		expect(target?.textContent).not.toContain('Modul Kotoba (言葉)');
		expect(target?.textContent).not.toContain('2 topik di level N5');
		expect(target?.querySelector('a[href="/belajar"]')).not.toBeNull();
		expect(target?.querySelector('h1')?.textContent?.trim()).toBe('Kotoba - Kosakata');
		expect(target?.querySelector('a[href="/review"]')).not.toBeNull();
		expect(target?.querySelector('a[href="/kotoba/topic-1"]')).not.toBeNull();
		expect(target?.querySelector('a[href="/kotoba/topic-2"]')).not.toBeNull();
		expect(target?.textContent).toContain('42 Kotoba');
		expect(target?.textContent).toContain('0 Latihan');
		expect(target?.textContent).toContain('5 Latihan');
	});

	it('navigates with updated query params when selecting level, category, and search', () => {
		renderView();

		const n4Button = Array.from(target?.querySelectorAll('button') ?? []).find(
			(btn) => btn.textContent?.trim() === 'N4'
		);
		n4Button?.click();
		expect(gotoMock).toHaveBeenCalledWith('/kotoba?level=N4', {
			keepFocus: true,
			noScroll: true
		});

		gotoMock.mockReset();
		const populerButton = Array.from(target?.querySelectorAll('button') ?? []).find(
			(btn) => btn.textContent?.trim() === 'Populer'
		);
		populerButton?.click();
		expect(gotoMock).toHaveBeenCalledWith('/kotoba?level=N5&category=Populer', {
			keepFocus: true,
			noScroll: true
		});

		gotoMock.mockReset();
		const searchInput = target?.querySelector('input[type="search"]') as HTMLInputElement;
		searchInput.value = 'sekolah';
		searchInput.dispatchEvent(new Event('input', { bubbles: true }));
		const form = target?.querySelector('form');
		form?.dispatchEvent(new Event('submit', { bubbles: true, cancelable: true }));
		expect(gotoMock).toHaveBeenCalledWith('/kotoba?level=N5&search=sekolah', {
			keepFocus: true,
			noScroll: true
		});
	});

	it('renders only active level filter pills', () => {
		renderView({
			activeLevels: ['N5', 'N3'],
			selectedLevel: 'N5'
		});

		const levelGroup = target?.querySelector('[aria-label="Filter level JLPT"]');
		const levelLabels = Array.from(levelGroup?.querySelectorAll('button') ?? []).map((btn) =>
			btn.textContent?.trim()
		);
		expect(levelLabels).toEqual(['N5', 'N3']);
	});

	it('shows unavailable state when no levels are active', () => {
		renderView({
			topics: [],
			activeLevels: [],
			selectedLevel: null
		});

		expect(target?.querySelector('[aria-label="Filter level JLPT"]')).toBeNull();
		expect(target?.querySelector('[role="status"]')?.textContent).toContain(
			'Belum ada level JLPT aktif'
		);
	});

	it('renders loadError alert and empty state cleanly', () => {
		renderView({
			topics: [],
			meta: { page: 1, limit: 12, total: 0, total_pages: 1 },
			loadError: 'Gagal memuat daftar topik kotoba.',
			initialSearch: 'xyz'
		});

		expect(target?.querySelector('[role="alert"]')?.textContent).toContain(
			'Gagal memuat daftar topik kotoba.'
		);
		expect(target?.querySelector('[role="status"]')?.textContent).toContain(
			'Topik tidak ditemukan'
		);
	});

	it('renders numbered pagination controls and navigates when selecting a page number', () => {
		renderView({
			meta: { page: 2, limit: 12, total: 36, total_pages: 3 }
		});

		const nav = target?.querySelector('[aria-label="Paginasi topik kotoba"]');
		expect(nav).not.toBeNull();
		expect(target?.textContent).toContain('Halaman 2 dari 3 (36 topik)');

		const page1 = nav?.querySelector('[data-value="1"]') as HTMLButtonElement | null;
		const page2 = nav?.querySelector('[data-value="2"]') as HTMLButtonElement | null;
		const page3 = nav?.querySelector('[data-value="3"]') as HTMLButtonElement | null;
		expect(page1?.textContent?.trim()).toBe('1');
		expect(page2?.textContent?.trim()).toBe('2');
		expect(page2?.getAttribute('aria-current')).toBe('page');
		expect(page3?.textContent?.trim()).toBe('3');

		page3?.click();
		expect(gotoMock).toHaveBeenCalledWith('/kotoba?level=N5&page=3', {
			keepFocus: true,
			noScroll: true
		});

		gotoMock.mockReset();
		page1?.click();
		expect(gotoMock).toHaveBeenCalledWith('/kotoba?level=N5', {
			keepFocus: true,
			noScroll: true
		});
	});

	it('persists current list query params in sessionStorage for back navigation', () => {
		page.url.searchParams.set('page', '2');
		page.url.searchParams.set('category', 'Dasar');
		try {
			renderView({
				meta: { page: 2, limit: 12, total: 24, total_pages: 2 }
			});
			expect(window.sessionStorage.getItem(KOTOBA_LIST_SEARCH_STORAGE_KEY)).toBe(
				'?level=N5&category=Dasar&page=2'
			);
		} finally {
			page.url.searchParams.delete('page');
			page.url.searchParams.delete('category');
		}
	});
});
