<script lang="ts">
	import type { PathSummary } from '$features/belajar/domain/entities/belajar-path.entity';
	import type { CourseDetail } from '../../domain/entities/course.entity';
	import {
		setCourseLearningContext,
		type CourseLearningContext
	} from '../contexts/course-learning-context.svelte';
	import CourseDetailView from './course-detail-view.svelte';

	interface Props {
		learning: CourseLearningContext;
		course: CourseDetail | null;
		errorMessage?: string | null;
		practiceStats?: PathSummary | null;
	}

	const { learning, course, errorMessage = null, practiceStats = null }: Props = $props();
	// svelte-ignore state_referenced_locally
	setCourseLearningContext(learning);
</script>

<CourseDetailView {course} {errorMessage} {practiceStats} />
