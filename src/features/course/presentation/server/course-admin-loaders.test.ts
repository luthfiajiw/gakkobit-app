import { describe, expect, it, vi } from 'vitest';
import type { ServerLoadEvent } from '@sveltejs/kit';

const mock = vi.hoisted(() => ({
	getAdminLevels: vi.fn()
}));

vi.mock('$dependencies/course.dependency', () => ({
	getCourseAdminCatalogUseCase: { exec: vi.fn() },
	getCourseAdminContentListUseCase: { exec: vi.fn() },
	getCourseAdminDetailUseCase: { exec: vi.fn() },
	getCourseAdminEditorUseCase: { exec: vi.fn() },
	getCourseAdminLevelsUseCase: { exec: mock.getAdminLevels },
	getCourseAdminLevelEditorUseCase: { exec: vi.fn() }
}));

import { loadCourseAdminLevels } from './course-admin-loaders';

describe('loadCourseAdminLevels', () => {
	it('forwards price_type and status query params and registers course:levels dependency', async () => {
		mock.getAdminLevels.mockResolvedValue({
			items: [{ id: '1', code: 'N5', name: 'JLPT N5', is_active: true }],
			meta: { page: 1, limit: 10, total: 1, total_pages: 1 }
		});
		const depends = vi.fn();
		const event = {
			depends,
			url: new URL('http://localhost/admin/levels?price_type=free&status=inactive&page=2&limit=20')
		} as unknown as ServerLoadEvent;

		const result = await loadCourseAdminLevels(event);

		expect(depends).toHaveBeenCalledWith('course:levels');
		expect(mock.getAdminLevels).toHaveBeenCalledWith(
			expect.objectContaining({
				page: 2,
				limit: 20,
				price_type: 'free',
				status: 'inactive'
			})
		);
		expect(result.levels).toHaveLength(1);
	});
});
