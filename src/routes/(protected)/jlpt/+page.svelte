<script lang="ts">
	import JlptCatalogView from '$features/jlpt/presentation/views/jlpt-catalog-view.svelte';
	import type { PageProps } from './$types';

	let { data }: PageProps = $props();
</script>

<svelte:head>
	<title>Simulasi Mock JLPT - Gakkobit</title>
</svelte:head>

<JlptCatalogView
	items={data.items}
	meta={data.meta}
	selectedLevel={data.selectedLevel}
	loadError={data.loadError}
/>
