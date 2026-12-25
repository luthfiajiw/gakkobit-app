import type {
	ActivityParent,
	CourseActivity,
	SearchResult
} from '../entities/course-activity.entity';
import type { CourseActivityRepository } from '../repositories/course-activity.repository';

export class ListCourseActivitiesUseCase {
	constructor(private readonly repository: CourseActivityRepository) {}
	exec(id: string, parent: ActivityParent): Promise<CourseActivity[]> {
		return this.repository.list(id, parent);
	}
}

export class SaveCourseActivitiesUseCase {
	constructor(private readonly repository: CourseActivityRepository) {}
	exec(id: string, parent: ActivityParent, rows: CourseActivity[]): Promise<CourseActivity[]> {
		return this.repository.save(id, parent, rows);
	}
}

export class SearchCourseActivityItemsUseCase {
	constructor(private readonly repository: CourseActivityRepository) {}
	exec(
		id: string,
		parent: ActivityParent,
		kind: string,
		q?: string,
		page?: number,
		pack?: string,
		onlyUnmapped?: boolean
	): Promise<SearchResult> {
		return this.repository.search(id, parent, kind, q, page, pack, onlyUnmapped);
	}
}
