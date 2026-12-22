<script lang="ts">
	import type { QuestionSet } from '$features/question/domain/entities/question.entity';
	import { setAssessmentContext } from '$features/question/presentation/contexts/assessment-context';
	import type { ModuleLesson } from '../../domain/entities/lesson.entity';
	import {
		setCourseLearningContext,
		type CourseLearningContext
	} from '../contexts/course-learning-context';
	import LessonView from './lesson-view.svelte';

	interface Props {
		practice?: import('$features/belajar/domain/entities/belajar-path.entity').PathNode[];
		learning: CourseLearningContext;
		moduleLessons: ModuleLesson[];
		moduleExams: Record<string, QuestionSet[]>;
		requestedLessonId?: string;
		onLessonOpened?: (lessonId: string) => void;
	}

	const {
		learning,
		moduleLessons,
		moduleExams,
		requestedLessonId,
		onLessonOpened,
		practice
	}: Props = $props();
	// svelte-ignore state_referenced_locally
	setCourseLearningContext(learning);
	setAssessmentContext({
		attemptResponse: null,
		setAttemptResponse: () => {},
		clearAttemptResponse: () => {}
	});
</script>

<LessonView
	{practice}
	courseId="course-1"
	{moduleLessons}
	{moduleExams}
	{requestedLessonId}
	{onLessonOpened}
/>
