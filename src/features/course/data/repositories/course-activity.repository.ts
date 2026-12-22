import { jsonRequest, v4Request } from '$lib/api/v4-request';

export interface ActivityItem {
	source_type: string;
	source_id: string;
	item_key: string;
	label: string | null;
	detail?: string;
	package_title: string;
	package_id: string;
	mapped?: boolean;
}
export interface CourseActivity {
	id?: string;
	title: string;
	description: string;
	activity_type: string;
	selection_mode: 'custom' | 'package';
	package_id?: string;
	estimated_minutes: number;
	is_published: boolean;
	items: ActivityItem[];
}
export interface SearchResult {
	items: ActivityItem[];
	total: number;
	unmapped: number;
}
export type ActivityParent = 'lesson' | 'module';
const path = (id: string, parent: ActivityParent) =>
	`/admin/${parent === 'module' ? 'modules' : 'lessons'}/${encodeURIComponent(id)}/activities`;
export const courseActivities = {
	list: (id: string, parent: ActivityParent) => v4Request<CourseActivity[]>(path(id, parent)),
	save: (id: string, parent: ActivityParent, rows: CourseActivity[]) =>
		v4Request<CourseActivity[]>(path(id, parent), jsonRequest('PUT', rows)),
	search: (
		id: string,
		parent: ActivityParent,
		kind: string,
		q = '',
		page = 1,
		pack = '',
		onlyUnmapped = false
	) =>
		v4Request<SearchResult>(
			`${path(id, parent)}/search?${new URLSearchParams({ kind, q, page: String(page), package: pack, unmapped: String(onlyUnmapped) })}`
		)
};
