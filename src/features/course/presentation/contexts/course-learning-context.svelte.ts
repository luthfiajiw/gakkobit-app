import { browser } from '$app/environment';
import { createContext } from 'svelte';
import type { Course, Module } from '../../domain/entities/course.entity';

export interface CourseLearningSelection {
	course: Course | null;
	module: Module | null;
	lessonId: string | null;
	preferFirstLesson?: boolean;
}

export interface CourseSelectOptions {
	preferFirstLesson?: boolean;
}

export interface CourseLearningContext extends Readonly<CourseLearningSelection> {
	select: (course: Course, module: Module, options?: CourseSelectOptions) => void;
	selectLesson: (lessonId: string | null) => void;
}

const STORAGE_KEY_PREFIX = 'course-learning-selection:';

function getStorageKey(courseId: string): string {
	return `${STORAGE_KEY_PREFIX}${courseId}`;
}

export function createCourseLearningState(
	getActiveCourseId: () => string | null | undefined
): CourseLearningContext {
	const selection = $state<CourseLearningSelection>({
		course: null,
		module: null,
		lessonId: null,
		preferFirstLesson: false
	});

	function clearSelection(): void {
		selection.course = null;
		selection.module = null;
		selection.lessonId = null;
		selection.preferFirstLesson = false;
	}

	function restoreSelection(courseId: string): void {
		try {
			const serialized = sessionStorage.getItem(getStorageKey(courseId));
			if (!serialized) {
				clearSelection();
				return;
			}

			const stored = JSON.parse(serialized) as Partial<CourseLearningSelection>;
			if (stored.course?.id !== courseId || !stored.module?.id) {
				sessionStorage.removeItem(getStorageKey(courseId));
				clearSelection();
				return;
			}

			selection.course = stored.course;
			selection.module = stored.module;
			selection.lessonId = typeof stored.lessonId === 'string' ? stored.lessonId : null;
			selection.preferFirstLesson = Boolean(stored.preferFirstLesson);
		} catch {
			clearSelection();
		}
	}

	function persistSelection(nextSelection: CourseLearningSelection): void {
		if (!browser || !nextSelection.course || !nextSelection.module) return;

		try {
			sessionStorage.setItem(getStorageKey(nextSelection.course.id), JSON.stringify(nextSelection));
		} catch {
			// Context remains usable when storage is unavailable or full.
		}
	}

	$effect(() => {
		const courseId = getActiveCourseId();
		if (browser && courseId) {
			restoreSelection(courseId);
		}
	});

	return {
		get course() {
			return selection.course;
		},
		get module() {
			return selection.module;
		},
		get lessonId() {
			return selection.lessonId;
		},
		get preferFirstLesson() {
			return Boolean(selection.preferFirstLesson);
		},
		select(course, module, options) {
			const preferFirstLesson = Boolean(options?.preferFirstLesson);
			const isSameSelection =
				selection.course?.id === course.id && selection.module?.id === module.id;
			const lessonId = preferFirstLesson || !isSameSelection ? null : selection.lessonId;
			selection.course = course;
			selection.module = module;
			selection.lessonId = lessonId;
			selection.preferFirstLesson = preferFirstLesson;
			persistSelection({ course, module, lessonId, preferFirstLesson });
		},
		selectLesson(lessonId) {
			selection.lessonId = lessonId;
			selection.preferFirstLesson = false;
			persistSelection({
				course: selection.course,
				module: selection.module,
				lessonId,
				preferFirstLesson: false
			});
		}
	};
}

export const [getCourseLearningContext, setCourseLearningContext] =
	createContext<CourseLearningContext>();

export function tryGetCourseLearningContext(): CourseLearningContext | null {
	try {
		return getCourseLearningContext();
	} catch {
		return null;
	}
}
