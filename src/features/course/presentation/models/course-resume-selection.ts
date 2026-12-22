import { resolve } from '$app/paths';

export const courseResumeCookieName = 'course-resume';

export interface CourseResumeSelection {
	courseId: string;
	lessonId: string;
}

const uuidPattern = /^[\da-f]{8}-[\da-f]{4}-[\da-f]{4}-[\da-f]{4}-[\da-f]{12}$/i;

export function rememberCourseResumeSelection(userId: string, selection: CourseResumeSelection) {
	const value = encodeURIComponent(JSON.stringify({ userId, ...selection }));
	const secure = location.protocol === 'https:' ? '; Secure' : '';
	try {
		document.cookie = `${courseResumeCookieName}=${value}; Path=${resolve('/dashboard')}; SameSite=Lax${secure}`;
	} catch {
		// Continue learning with history if the browser blocks cookies.
	}
}

export function readCourseResumeSelection(
	value: string | undefined,
	userId: string
): CourseResumeSelection | null {
	if (!value) return null;

	try {
		const selection: unknown = JSON.parse(value);
		if (
			selection &&
			typeof selection === 'object' &&
			'userId' in selection &&
			selection.userId === userId &&
			'courseId' in selection &&
			typeof selection.courseId === 'string' &&
			uuidPattern.test(selection.courseId) &&
			'lessonId' in selection &&
			typeof selection.lessonId === 'string' &&
			uuidPattern.test(selection.lessonId)
		) {
			return { courseId: selection.courseId, lessonId: selection.lessonId };
		}
	} catch {
		// An invalid browser hint can be ignored in favor of learning history.
	}

	return null;
}
