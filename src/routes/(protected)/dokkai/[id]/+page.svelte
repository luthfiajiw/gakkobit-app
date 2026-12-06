<script lang="ts">
	import ReadingDetailView from '$features/reading/presentation/views/reading-detail-view.svelte';
	import type { PageProps } from './$types';

	let { data }: PageProps = $props();
</script>

<svelte:head>
	<title>{data.detail.title} | Dokkai - Gakkobit</title>
	<meta name="description" content={`Bacaan Dokkai level ${data.detail.level}: ${data.detail.title}.`} />
</svelte:head>

<ReadingDetailView detail={data.detail} />
