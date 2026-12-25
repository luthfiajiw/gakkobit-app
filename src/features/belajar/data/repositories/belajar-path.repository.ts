import { v4Request } from '$lib/api/v4-request';
import type { LearningPath, PracticeDetail } from '../../domain/entities/belajar-path.entity';
import type { LearningPathRepository } from '../../domain/repositories/belajar-path.repository';

const activity = (id: string) => `/learning-activities/${encodeURIComponent(id)}`;

export class LearningPathRepositoryImpl implements LearningPathRepository {
	constructor(private readonly fetcher: typeof fetch) {}

	path(course?: string): Promise<LearningPath> {
		return v4Request<LearningPath>(
			course ? `/courses/${encodeURIComponent(course)}/learning-path` : '/learning-path',
			undefined,
			this.fetcher
		);
	}

	detail(id: string): Promise<PracticeDetail> {
		return v4Request<PracticeDetail>(activity(id), undefined, this.fetcher);
	}

	action(id: string, action: 'start' | 'skip'): Promise<PracticeDetail> {
		return v4Request<PracticeDetail>(`${activity(id)}/${action}`, { method: 'POST' }, this.fetcher);
	}

	study(id: string, item: string): Promise<PracticeDetail> {
		return v4Request<PracticeDetail>(
			`${activity(id)}/study/${encodeURIComponent(item)}`,
			{ method: 'POST' },
			this.fetcher
		);
	}

	enroll(id: string): Promise<{ added: number }> {
		return v4Request<{ added: number }>(
			`${activity(id)}/srs`,
			{ method: 'POST' },
			this.fetcher
		);
	}
}
