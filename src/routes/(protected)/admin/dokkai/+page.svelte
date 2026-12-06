<script lang="ts">
	import ReadingAdminView from '$features/reading/presentation/views/reading-admin-view.svelte';
	import type { PageProps } from './$types';

	let { data }: PageProps = $props();
</script>

<svelte:head>
	<title>Dokkai | Admin - Gakkobit</title>
	<meta name="description" content="Kelola bacaan Dokkai, anotasi token, dan soal pemahaman." />
</svelte:head>

<ReadingAdminView items={data.items} meta={data.meta} />
