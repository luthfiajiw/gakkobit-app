<script lang="ts">
	import JlptAdminQuestionsView from '$features/jlpt/presentation/views/jlpt-admin-questions-view.svelte';
	import type { PageProps } from './$types';

	let { data }: PageProps = $props();
</script>

<svelte:head>
	<title>Bank Soal JLPT - Admin Gakkobit</title>
</svelte:head>

<JlptAdminQuestionsView items={data.items} meta={data.meta} filters={data.filters} />
