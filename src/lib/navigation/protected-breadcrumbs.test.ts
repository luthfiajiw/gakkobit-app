import { describe, expect, it, vi } from 'vitest';

vi.mock('$app/paths', () => ({ resolve: (p: string) => p }));

import { buildProtectedBreadcrumbs } from './protected-breadcrumbs';

describe('buildProtectedBreadcrumbs', () => {
	it('returns empty list for unknown or non-protected routes', () => {
		expect(buildProtectedBreadcrumbs(null, {})).toEqual([]);
		expect(buildProtectedBreadcrumbs('/(protected)/admin/users', {})).toEqual([]);
	});

	it('builds nested trail and skips URL-only intermediate segments', () => {
		expect(
			buildProtectedBreadcrumbs('/(protected)/courses/[id]/lessons', { id: 'course 1' })
		).toEqual([
			{ label: 'Kursus', href: '/courses' },
			{ label: 'Detail Kursus', href: '/courses/course%201' },
			{ label: 'Materi', href: '/courses/course%201/lessons' }
		]);

		expect(
			buildProtectedBreadcrumbs('/(protected)/jlpt/placement/results/[attemptId]', {
				attemptId: 'att-1'
			})
		).toEqual([
			{ label: 'Simulasi JLPT', href: '/jlpt' },
			{ label: 'Placement Test', href: '/jlpt/placement' },
			{ label: 'Hasil Placement Test', href: '/jlpt/placement/results/att-1' }
		]);
	});
});
