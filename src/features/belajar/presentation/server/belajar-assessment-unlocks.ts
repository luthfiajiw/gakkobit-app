import { env } from '$env/dynamic/private';
import { learningPathRepository } from '$dependencies/belajar.dependency';
import { pathActivities } from '../models/belajar-path.model';

export async function loadLockedPractice(
	courseId: string | null,
	lessonId: string | null,
	moduleId: string | null
) {
	if (!courseId || env.LEARNING_PATH_ENABLED === 'false') return [];
	const path = await learningPathRepository.path(courseId).catch(() => null);
	if (!path) return [];
	return pathActivities(path).filter(
		({ status, prerequisite }) =>
			status === 'locked' &&
			prerequisite.id === (prerequisite.type === 'lesson_completed' ? lessonId : moduleId)
	);
}
