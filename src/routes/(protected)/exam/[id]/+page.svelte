<script lang="ts">
	import AssessmentView from '$features/question/presentation/views/assessment-view.svelte';
	import type { PageProps } from './$types';

	let { data }: PageProps = $props();
</script>

<AssessmentView
	courseId={data.courseId}
	lockedPractice={data.lockedPractice}
	questionSetId={data.questionSetId}
	backHref={data.backHref}
	errorMessage={data.errorMessage}
	expectedKind="final_exam"
/>
