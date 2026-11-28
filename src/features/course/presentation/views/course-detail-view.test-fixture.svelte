<script lang="ts">
	import type { CourseDetail } from '../../domain/entities/course.entity';
	import {
		setCourseLearningContext,
		type CourseLearningContext
	} from '../contexts/course-learning-context';
	import CourseDetailView from './course-detail-view.svelte';

	interface Props {
		learning: CourseLearningContext;
		course: CourseDetail | null;
		errorMessage?: string | null;
	}

	const { learning, course, errorMessage = null }: Props = $props();
	// svelte-ignore state_referenced_locally
	setCourseLearningContext(learning);
</script>

<CourseDetailView {course} {errorMessage} />
