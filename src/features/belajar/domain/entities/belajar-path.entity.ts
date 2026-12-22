import type { Course } from '$features/course/domain/entities/course.entity';
import type { SpeakingSourceType } from '$features/speaking/domain/entities/speaking.entity';

export type PracticeKind = 'kotoba' | 'kanji' | 'grammar' | 'reading' | 'listening' | 'speaking';
export interface PathNode {
	id: string;
	type: PracticeKind;
	title: string;
	status: 'locked' | 'available' | 'in_progress' | 'completed';
	estimated_minutes: number;
	completed_items: number;
	total_items: number;
	skipped: boolean;
	prerequisite: {
		type: 'lesson_completed' | 'module_completed';
		id: string;
		title: string;
		is_completed: boolean;
	};
}
export interface PathSummary {
	total_activities: number;
	unlocked_activities: number;
	completed_activities: number;
	estimated_minutes: number;
	completion_percentage: number;
}
export interface LearningPath {
	courses: Course[];
	course_id: string;
	units: {
		module_id: string;
		title: string;
		order_index: number;
		summary: PathSummary;
		activities: PathNode[];
	}[];
	summary: PathSummary;
	recommended_activity_id: string | null;
}
export type PracticeLibrary = Partial<Record<PracticeKind, { available: number; studied: number }>>;
interface PracticeItem {
	id: string;
	source_id: string;
	item_key: string;
	label: string;
	detail: string;
	completed: boolean;
	in_srs: boolean;
}
interface PracticeBase {
	id: string;
	title: string;
	description: string;
	level: string;
	course_id: string;
	lesson_id: string | null;
	module_id: string;
}
export type PracticeDetail = PracticeBase &
	(
		| { activity_type: 'speaking'; items: (PracticeItem & { source_type: SpeakingSourceType })[] }
		| { activity_type: Exclude<PracticeKind, 'speaking'>; items: PracticeItem[] }
	);
