<script lang="ts">
	import type { QuestionSet } from '$features/question/domain/entities/question.entity';
	import { setAssessmentContext } from '$features/question/presentation/contexts/assessment-context.svelte';
	import type { ModuleLesson } from '../../domain/entities/lesson.entity';
	import {
		setCourseLearningContext,
		type CourseLearningContext
	} from '../contexts/course-learning-context.svelte';
	import LessonView from './lesson-view.svelte';

	interface Props {
		learning: CourseLearningContext;
		moduleLessons: ModuleLesson[];
		moduleExams: Record<string, QuestionSet[]>;
		requestedLessonId?: string;
		onLessonOpened?: (lessonId: string) => void;
	}

	const { learning, moduleLessons, moduleExams, requestedLessonId, onLessonOpened }: Props =
		$props();
	// svelte-ignore state_referenced_locally
	setCourseLearningContext(learning);
	setAssessmentContext({
		attemptResponse: null,
		setAttemptResponse: () => {},
		clearAttemptResponse: () => {}
	});
</script>

<LessonView
	courseId="course-1"
	{moduleLessons}
	{moduleExams}
	{requestedLessonId}
	{onLessonOpened}
/>
