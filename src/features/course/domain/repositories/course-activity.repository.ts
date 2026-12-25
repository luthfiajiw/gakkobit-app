import type {
	ActivityParent,
	CourseActivity,
	SearchResult
} from '../entities/course-activity.entity';

export interface CourseActivityRepository {
	list(id: string, parent: ActivityParent): Promise<CourseActivity[]>;
	save(id: string, parent: ActivityParent, rows: CourseActivity[]): Promise<CourseActivity[]>;
	search(
		id: string,
		parent: ActivityParent,
		kind: string,
		q?: string,
		page?: number,
		pack?: string,
		onlyUnmapped?: boolean
	): Promise<SearchResult>;
}
