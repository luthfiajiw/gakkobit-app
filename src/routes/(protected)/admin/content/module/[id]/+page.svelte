<script lang="ts">
	import View from '$features/course/presentation/views/course-admin-editor-view.svelte';
	import QuestionAdminSetsView from '$features/question/presentation/views/question-admin-sets-view.svelte';
	import type { PageProps } from './$types';
	let { data, form }: PageProps = $props();
</script>

<View {data} {form}>
	{#snippet assessments(id, title, archived)}
		<QuestionAdminSetsView parent="module" {id} {title} {archived} />
	{/snippet}
</View>
