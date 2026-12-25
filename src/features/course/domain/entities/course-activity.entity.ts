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
