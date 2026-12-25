import { jsonRequest, v4Request } from '$lib/api/v4-request';
import type {
	ActivityParent,
	CourseActivity,
	SearchResult
} from '../../domain/entities/course-activity.entity';
import type { CourseActivityRepository } from '../../domain/repositories/course-activity.repository';

export type {
	ActivityItem,
	ActivityParent,
	CourseActivity,
	SearchResult
} from '../../domain/entities/course-activity.entity';

const path = (id: string, parent: ActivityParent) =>
	`/admin/${parent === 'module' ? 'modules' : 'lessons'}/${encodeURIComponent(id)}/activities`;

export class CourseActivityRepositoryImpl implements CourseActivityRepository {
	constructor(private readonly fetcher: typeof fetch) {}

	list(id: string, parent: ActivityParent): Promise<CourseActivity[]> {
		return v4Request<CourseActivity[]>(path(id, parent), undefined, this.fetcher);
	}

	save(id: string, parent: ActivityParent, rows: CourseActivity[]): Promise<CourseActivity[]> {
		return v4Request<CourseActivity[]>(path(id, parent), jsonRequest('PUT', rows), this.fetcher);
	}

	search(
		id: string,
		parent: ActivityParent,
		kind: string,
		q = '',
		page = 1,
		pack = '',
		onlyUnmapped = false
	): Promise<SearchResult> {
		return v4Request<SearchResult>(
			`${path(id, parent)}/search?${new URLSearchParams({
				kind,
				q,
				page: String(page),
				package: pack,
				unmapped: String(onlyUnmapped)
			})}`,
			undefined,
			this.fetcher
		);
	}
}
