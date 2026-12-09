<script lang="ts">
	import ShadowingView from '$features/speaking/presentation/views/shadowing-view.svelte';
	import type { PageData } from './$types';

	let { data }: { data: PageData } = $props();
</script>

<svelte:head>
	<title>Shadowing &amp; Pelafalan — Gakkobit</title>
</svelte:head>

<ShadowingView
	items={data.items}
	meta={data.meta}
	quota={data.quota}
	activeLevels={data.activeLevels}
	selectedLevel={data.selectedLevel}
	selectedSource={data.selectedSource}
	loadError={data.loadError}
/>
