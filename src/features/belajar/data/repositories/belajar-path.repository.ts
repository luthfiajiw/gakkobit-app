import { v4Request } from '$lib/api/v4-request';
import type { LearningPath, PracticeDetail } from '../../domain/entities/belajar-path.entity';

const activity = (id: string) => `/learning-activities/${encodeURIComponent(id)}`;
export function createLearningPathRepository() {
	return {
		path: (course?: string) =>
			v4Request<LearningPath>(
				course ? `/courses/${encodeURIComponent(course)}/learning-path` : '/learning-path'
			),
		detail: (id: string) => v4Request<PracticeDetail>(activity(id)),
		action: (id: string, action: 'start' | 'skip') =>
			v4Request<PracticeDetail>(`${activity(id)}/${action}`, { method: 'POST' }),
		study: (id: string, item: string) =>
			v4Request<PracticeDetail>(`${activity(id)}/study/${encodeURIComponent(item)}`, {
				method: 'POST'
			}),
		enroll: (id: string) => v4Request<{ added: number }>(`${activity(id)}/srs`, { method: 'POST' })
	};
}
