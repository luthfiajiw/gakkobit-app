<script lang="ts">
	import JlptPlacementView from '$features/jlpt/presentation/views/jlpt-placement-view.svelte';
	import type { PageProps } from './$types';

	let { data }: PageProps = $props();
</script>

<svelte:head>
	<title>Placement Test - Persiapan JLPT Gakkobit</title>
</svelte:head>

<JlptPlacementView
	initialStatus={data.status}
	initialAttempt={data.attempt}
	loadError={data.loadError}
/>
