import { afterEach, expect, it, vi } from 'vitest';
import { flushSync, mount, unmount } from 'svelte';
import Editor from './course-activity-editor.svelte';
import type { CourseActivity } from '../../domain/entities/course-activity.entity';

const mock = vi.hoisted(() => ({ list: vi.fn(), search: vi.fn(), save: vi.fn() }));
vi.mock('$dependencies/course.dependency', () => ({
	listCourseActivitiesUseCase: { exec: mock.list },
	searchCourseActivityItemsUseCase: { exec: mock.search },
	saveCourseActivitiesUseCase: { exec: mock.save }
}));
vi.mock('$app/navigation', () => ({ goto: vi.fn() }));
vi.mock('$app/paths', () => ({ resolve: (url: string) => url }));
afterEach(() => {
	vi.resetAllMocks();
});

it('selects a package, reorders items and saves a custom subset for the current module', async () => {
	const items = ['水', '火', '木'].map((label) => ({
		label,
		source_id: label,
		source_type: 'vocabulary',
		item_key: '',
		package_id: 'topic',
		package_title: 'Alam'
	}));
	mock.list.mockResolvedValue([]);
	mock.search.mockResolvedValue({ items, total: 3, unmapped: 3 });
	mock.save.mockImplementation(
		async (_id: string, _parent: string, rows: CourseActivity[]) => rows
	);
	const app = mount(Editor, {
		target: document.body,
		props: { id: 'module-id', parent: 'module' }
	});
	const button = (text: string) =>
		[...document.querySelectorAll('button')].find((b) => b.textContent?.includes(text));
	try {
		await vi.waitFor(() => expect(button('Tambah latihan')).toBeDefined());
		expect(document.body.textContent).toContain('Belum ada latihan pendukung');
		button('Tambah latihan')!.click();
		await vi.waitFor(() =>
			expect(document.activeElement).toBe(
				document.querySelector('[placeholder="Contoh: Kosakata perkenalan"]')
			)
		);
		const title = document.activeElement as HTMLInputElement;
		title.value = 'Kosakata alam';
		title.dispatchEvent(new Event('input', { bubbles: true }));
		button('Gunakan satu paket')!.click();
		await vi.waitFor(() => expect(button('Gunakan paket')).toBeDefined(), {
			timeout: 5000
		});
		document.querySelector<HTMLButtonElement>('[aria-label="Gunakan paket Alam"]')!.click();
		await vi.waitFor(() => expect(document.body.textContent).toContain('3 item dipilih'));
		expect(mock.search).toHaveBeenCalledWith('module-id', 'module', 'kotoba', '', 1, 'topic');
		document.querySelector<HTMLButtonElement>('[aria-label="Naikkan item 2"]')!.click();
		flushSync();
		button('Pilih item satu per satu')!.click();
		flushSync();
		document.querySelector<HTMLButtonElement>('[aria-label="Keluarkan item 1"]')!.click();
		flushSync();
		button('Simpan draf latihan')!.click();
		await vi.waitFor(() => expect(document.body.textContent).toContain('Draf latihan disimpan.'));
		expect(mock.save).toHaveBeenCalledWith('module-id', 'module', [
			expect.objectContaining({
				selection_mode: 'custom',
				title: 'Kosakata alam',
				items: [items[0], items[2]],
				is_published: false
			})
		]);
	} finally {
		await unmount(app);
	}
}, 10000);

it('explains a missing content selection and discards the draft on cancel', async () => {
	mock.list.mockResolvedValue([]);
	mock.search.mockResolvedValue({ items: [], total: 0, unmapped: 0 });
	const app = mount(Editor, {
		target: document.body,
		props: { id: 'lesson-id', parent: 'lesson' }
	});
	const button = (text: string) =>
		[...document.querySelectorAll('button')].find((b) => b.textContent?.includes(text));
	try {
		await vi.waitFor(() => expect(button('Tambah latihan')).toBeDefined());
		button('Tambah latihan')!.click();
		const title = await vi.waitFor(() => {
			const input = document.querySelector<HTMLInputElement>(
				'[placeholder="Contoh: Kosakata perkenalan"]'
			);
			expect(input).not.toBeNull();
			return input!;
		});
		title.value = 'Judul percobaan';
		title.dispatchEvent(new Event('input', { bubbles: true }));
		flushSync();
		button('Simpan draf latihan')!.click();
		await vi.waitFor(() =>
			expect(document.querySelector('[role="alert"]')?.textContent).toContain(
				'Pilih minimal satu item'
			)
		);
		button('Batal')!.click();
		await vi.waitFor(() =>
			expect(document.body.textContent).toContain('Belum ada latihan pendukung')
		);
		expect(mock.save).not.toHaveBeenCalled();
	} finally {
		await unmount(app);
	}
});

it('keeps the stored order when saving a reorder fails', async () => {
	const rows: CourseActivity[] = ['Salam', 'Perkenalan'].map((title) => ({
		id: title,
		title,
		description: '',
		activity_type: 'kotoba',
		estimated_minutes: 5,
		is_published: true,
		selection_mode: 'custom',
		items: []
	}));
	mock.list.mockResolvedValue(rows);
	mock.save.mockRejectedValue(new Error('Coba lagi.'));
	const app = mount(Editor, {
		target: document.body,
		props: { id: 'lesson-id', parent: 'lesson' }
	});
	try {
		const handle = await vi.waitFor(() => {
			const control = document.querySelector<HTMLButtonElement>(
				'[aria-label="Naikkan Perkenalan"]'
			);
			expect(control).not.toBeNull();
			return control!;
		});
		handle.click();
		await vi.waitFor(() =>
			expect(document.querySelector('[role="alert"]')?.textContent).toContain('Coba lagi.')
		);
		expect(mock.save).toHaveBeenCalledWith('lesson-id', 'lesson', [rows[1], rows[0]]);
		expect(document.querySelector('ol li')?.textContent).toContain('1. Salam');
	} finally {
		await unmount(app);
	}
});
