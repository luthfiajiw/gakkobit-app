import { afterEach, expect, it, vi } from 'vitest';
import { flushSync, mount, unmount } from 'svelte';
import Practice from './belajar-practice-view.svelte';
import type { PracticeDetail } from '../../domain/entities/belajar-path.entity';

const mock = vi.hoisted(() => ({
	study: vi.fn(),
	enroll: vi.fn(),
	action: vi.fn(async () => undefined)
}));
vi.mock('$dependencies/belajar.dependency', () => ({ learningPathRepository: mock }));
vi.mock('$app/navigation', () => ({ invalidateAll: vi.fn() }));
vi.mock('$app/paths', () => ({ resolve: (v: string) => v }));
const base = {
	id: 'extra',
	level: 'N5',
	course_id: 'course',
	lesson_id: 'lesson',
	module_id: 'module',
	title: 'Salam',
	description: '',
	items: [
		{
			id: 'entry',
			source_id: 'source',
			item_key: '',
			label: '水',
			detail: 'みず · air',
			completed: false,
			in_srs: false
		}
	]
};
let app: ReturnType<typeof mount>;
function render(initial: PracticeDetail) {
	app = mount(Practice, { target: document.body, props: { initial, celebrate: false } });
	flushSync();
}
afterEach(async () => {
	if (app) await unmount(app);
	vi.clearAllMocks();
});
it.each([
	['kanji', 'kanji'],
	['grammar', 'bunpou/points'],
	['reading', 'dokkai'],
	['listening', 'choukai']
] as const)('routes %s to its own activity with a return link', (kind, route) => {
	render({ ...base, activity_type: kind });
	const link = document.querySelector<HTMLAnchorElement>('a[href*="latihan="]')!;
	expect(link.pathname).toBe(`/${route}/source`);
	expect(link.search).toBe('?latihan=extra&course=course');
});
it('uses a separate first study action for Kotoba and does not auto-enroll', async () => {
	const initial = { ...base, activity_type: 'kotoba' } as const;
	mock.study.mockResolvedValue({ ...initial, items: [{ ...base.items[0], completed: true }] });
	render(initial);
	const progress = document.querySelector('[role="progressbar"][aria-label="Progres latihan"]')!;
	expect(progress.getAttribute('aria-valuenow')).toBe('0');
	expect(progress.getAttribute('aria-valuemax')).toBe('1');
	const button = (s: string) =>
		[...document.querySelectorAll('button')].find((b) => b.textContent?.includes(s))!;
	expect(button('Sudah dipelajari').disabled).toBe(true);
	button('Ketuk').click();
	flushSync();
	button('Sudah dipelajari').click();
	await vi.waitFor(() => expect(document.body.textContent).toContain('Latihan selesai'));
	expect(progress.getAttribute('aria-valuenow')).toBe('1');
	expect(progress.getAttribute('aria-valuemax')).toBe('1');
	expect(mock.study).toHaveBeenCalledWith('extra', 'entry');
	expect(mock.enroll).not.toHaveBeenCalled();
});
it('renders the mapped shadowing phrase', () => {
	render({
		...base,
		activity_type: 'speaking',
		items: [{ ...base.items[0], source_type: 'kotoba', item_key: 'word:source' }]
	});
	expect(document.body.textContent).toContain('水');
});
