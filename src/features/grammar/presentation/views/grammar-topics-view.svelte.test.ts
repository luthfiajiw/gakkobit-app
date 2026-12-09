import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { flushSync, mount, unmount } from 'svelte';
import type { GrammarTopicSummary } from '../../domain/entities/grammar.entity';
import GrammarTopicsView from './grammar-topics-view.svelte';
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
		url: new URL('http://localhost/bunpou?level=N5')
	}
}));

const sampleTopics: GrammarTopicSummary[] = [
	{
		id: 'topic-1',
		title: 'Kalimat Dasar',
		description: 'Pola kalimat dasar dengan partikel は dan です.',
		level: 'N5',
		order_index: 1,
		point_count: 5,
		enrolled: false,
		enrolled_at: null,
		total_cards: 5,
		new_cards: 5,
		learning_cards: 0,
		review_cards: 0,
		mastered_cards: 0,
		due_cards: 0
	}
];

let mounted: ReturnType<typeof mount> | null = null;
let target: HTMLDivElement | null = null;

function renderView(overrides: Partial<Parameters<typeof GrammarTopicsView>[1]> = {}) {
	target = document.createElement('div');
	document.body.appendChild(target);
	mounted = mount(GrammarTopicsView, {
		target,
		props: {
			topics: sampleTopics,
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

describe('GrammarTopicsView', () => {
	it('renders only active level filter pills and navigates on level click', () => {
		renderView({ activeLevels: ['N5', 'N4'], selectedLevel: 'N5' });

		const levelGroup = target?.querySelector('[aria-label="Filter level JLPT"]');
		const levelLabels = Array.from(levelGroup?.querySelectorAll('button') ?? []).map((btn) =>
			btn.textContent?.trim()
		);
		expect(levelLabels).toEqual(['N5', 'N4']);

		const n4Button = Array.from(levelGroup?.querySelectorAll('button') ?? []).find(
			(btn) => btn.textContent?.trim() === 'N4'
		);
		n4Button?.click();
		expect(gotoMock).toHaveBeenCalledWith('/bunpou?level=N4', {
			keepFocus: true,
			noScroll: true
		});
	});

	it('renders unavailable state when no active levels exist', () => {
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
});
