<script lang="ts">
	import ListeningSetsView from '$features/listening/presentation/views/listening-sets-view.svelte';
	import type { PageData } from './$types';

	let { data }: { data: PageData } = $props();
</script>

<svelte:head>
	<title>Choukai - Menyimak — Gakkobit</title>
</svelte:head>

<ListeningSetsView
	items={data.items}
	meta={data.meta}
	activeLevels={data.activeLevels}
	selectedLevel={data.selectedLevel}
	selectedType={data.selectedType}
	initialSearch={data.initialSearch}
	loadError={data.loadError}
/>
