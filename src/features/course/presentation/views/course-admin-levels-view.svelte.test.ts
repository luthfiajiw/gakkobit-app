import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { page } from 'vitest/browser';
import { flushSync, mount, unmount } from 'svelte';
import CourseAdminLevelsView from './course-admin-levels-view.svelte';
import CourseAdminLevelEditorView from './course-admin-level-editor-view.svelte';
import type { CourseAdminLevel } from '$features/course/domain/entities/course-admin.entity';
import '../../../../routes/layout.css';

const mock = vi.hoisted(() => ({
	deleteLevel: vi.fn(),
	updateLevelStatus: vi.fn(),
	goto: vi.fn(),
	invalidate: vi.fn(),
	toastSuccess: vi.fn(),
	toastError: vi.fn(),
	searchParams: new URLSearchParams()
}));

vi.mock('$dependencies/course.dependency', () => ({
	deleteCourseAdminLevelUseCase: { exec: mock.deleteLevel },
	updateCourseAdminLevelStatusUseCase: { exec: mock.updateLevelStatus }
}));

vi.mock('$app/navigation', () => ({
	goto: mock.goto,
	invalidate: mock.invalidate
}));

vi.mock('$app/paths', () => ({
	resolve: (path: string, params?: Record<string, string>) =>
		params?.id ? path.replace('[id]', params.id) : path
}));

vi.mock('$app/state', () => ({
	page: {
		get url() {
			return new URL(`http://localhost/admin/levels?${mock.searchParams.toString()}`);
		}
	},
	navigating: { to: null }
}));

vi.mock('$app/forms', () => ({
	enhance: () => ({ destroy() {} })
}));

vi.mock('svelte-sonner', () => ({
	toast: {
		success: mock.toastSuccess,
		error: mock.toastError
	}
}));

const activeLevel: CourseAdminLevel = {
	id: '11111111-1111-4111-8111-111111111111',
	code: 'N5',
	name: 'JLPT N5',
	tag: 'Pemula',
	description: 'Level dasar',
	order_index: 0,
	price: 0,
	is_active: true,
	points: ['Dasar']
};

const inactiveLevel: CourseAdminLevel = {
	id: '22222222-2222-4222-8222-222222222222',
	code: 'N4',
	name: 'JLPT N4',
	tag: null,
	description: 'Level lanjutan',
	order_index: 1,
	price: 49000,
	is_active: false,
	points: []
};

let component: ReturnType<typeof mount> | undefined;

beforeEach(() => {
	mock.deleteLevel.mockReset();
	mock.updateLevelStatus.mockReset();
	mock.goto.mockReset();
	mock.invalidate.mockReset().mockResolvedValue(undefined);
	mock.toastSuccess.mockReset();
	mock.toastError.mockReset();
	mock.searchParams = new URLSearchParams();
});

afterEach(() => {
	if (component) {
		unmount(component);
		component = undefined;
	}
	document.body.innerHTML = '';
});

describe('CourseAdminLevelsView', () => {
	it('renders status badges and status filter dropdown', () => {
		const target = document.createElement('div');
		document.body.appendChild(target);
		component = mount(CourseAdminLevelsView, {
			target,
			props: {
				data: {
					levels: [activeLevel, inactiveLevel],
					meta: { page: 1, limit: 10, total: 2, total_pages: 1 }
				}
			}
		});
		flushSync();

		expect(target.textContent).toContain('Aktif');
		expect(target.textContent).toContain('Nonaktif');
		expect(target.querySelector('[aria-label="Filter status"]')).not.toBeNull();
	});

	it('returns to the first page and preserves filters when the page size changes', async () => {
		mock.searchParams = new URLSearchParams('page=2&status=active');
		const target = document.createElement('div');
		document.body.appendChild(target);
		component = mount(CourseAdminLevelsView, {
			target,
			props: {
				data: {
					levels: [activeLevel],
					meta: { page: 2, limit: 10, total: 30, total_pages: 3 }
				}
			}
		});

		const picker = page.getByRole('combobox', { name: 'Per halaman:' });
		await expect.element(picker).toHaveTextContent('10');
		await picker.click();
		await page.getByRole('option', { name: '20', exact: true }).click();

		expect(mock.goto).toHaveBeenCalledWith(
			'/admin/levels?status=active&limit=20',
			expect.objectContaining({ keepFocus: true })
		);
	});

	it('quick-toggles level status and invalidates course:levels', async () => {
		mock.updateLevelStatus.mockResolvedValue({ ...inactiveLevel, is_active: true });

		const target = document.createElement('div');
		document.body.appendChild(target);
		component = mount(CourseAdminLevelsView, {
			target,
			props: {
				data: {
					levels: [inactiveLevel],
					meta: { page: 1, limit: 10, total: 1, total_pages: 1 }
				}
			}
		});
		flushSync();

		const actionTrigger = target.querySelector<HTMLButtonElement>('[aria-label="Aksi level N4"]');
		expect(actionTrigger).not.toBeNull();
		actionTrigger!.click();
		flushSync();

		const toggleItem = document.body.querySelector<HTMLElement>(
			'[aria-label="Aktifkan level N4"]'
		);
		expect(toggleItem).not.toBeNull();
		toggleItem!.click();

		await vi.waitFor(() => {
			expect(mock.updateLevelStatus).toHaveBeenCalledWith(inactiveLevel.id, true);
			expect(mock.invalidate).toHaveBeenCalledWith('course:levels');
			expect(mock.toastSuccess).toHaveBeenCalled();
		});
	});
});

describe('CourseAdminLevelEditorView', () => {
	it('renders is_active toggle and includes is_active in payload', () => {
		const target = document.createElement('div');
		document.body.appendChild(target);
		component = mount(CourseAdminLevelEditorView, {
			target,
			props: {
				data: {
					id: 'new',
					level: {
						id: 'new',
						code: 'N3',
						name: 'JLPT N3',
						tag: null,
						description: '',
						order_index: 2,
						price: 0,
						is_active: false,
						points: []
					}
				}
			}
		});
		flushSync();

		expect(target.textContent).toContain('Aktifkan Level');
		expect(target.textContent).toContain(
			'Level yang nonaktif disembunyikan dari pengguna, halaman pricing, dan landing page.'
		);

		const hiddenPayload = target.querySelector<HTMLInputElement>('input[name="payload"]');
		expect(hiddenPayload).not.toBeNull();
		expect(JSON.parse(hiddenPayload!.value).is_active).toBe(false);

		const checkbox = target.querySelector<HTMLButtonElement>('#level-is-active');
		expect(checkbox).not.toBeNull();
		checkbox!.click();
		flushSync();

		expect(JSON.parse(hiddenPayload!.value).is_active).toBe(true);
	});
});
