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

export const [getCourseLearningContext, setCourseLearningContext] =
	createContext<CourseLearningContext>();
