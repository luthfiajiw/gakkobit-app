<script lang="ts">
	import LessonView from '$features/course/presentation/views/lesson-view.svelte';
	import { rememberCourseResumeSelection } from '$features/course/presentation/models/course-resume-selection';
	import type { PageProps } from './$types';

	let { data }: PageProps = $props();

	function rememberOpenedLesson(lessonId: string) {
		if (data.user) {
			rememberCourseResumeSelection(data.user.id, { courseId: data.courseId, lessonId });
		}
	}
</script>

<svelte:head>
	<title>Kelas - Gakkobit</title>
	<meta name="description" content="Halaman pelajaran kursus bahasa Jepang" />
</svelte:head>

<LessonView
	practice={data.practice}
	courseId={data.courseId}
	requestedLessonId={data.requestedLessonId}
	moduleLessons={data.moduleLessons}
	moduleExams={data.moduleExams}
	errorMessage={data.moduleLessonsError}
	onLessonOpened={rememberOpenedLesson}
/>
