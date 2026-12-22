import { v4Request } from '$lib/api/v4-request';
import type { PageServerLoad } from './$types';

interface Coverage {
	inventory: {
		level: string;
		activity_type: string;
		total: number;
		unmapped: number;
		reused: number;
	}[];
	courses: { id: string; title: string }[];
	targets: {
		level: string;
		course: string;
		kind: 'lesson' | 'module';
		id: string;
		title: string;
		items: number;
		missing: number;
		drafts: number;
	}[];
}
export const load: PageServerLoad = async ({ url }) => {
	const course = url.searchParams.get('course') ?? '';
	const kind = url.searchParams.get('kind') ?? '';
	const report = await v4Request<Coverage>(
		`/admin/learning-content/coverage?${new URLSearchParams({ course, kind })}`
	).catch(() => null);
	return { report, course, kind };
};
