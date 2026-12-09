<script lang="ts">
	import ReadingListView from '$features/reading/presentation/views/reading-list-view.svelte';
	import type { PageProps } from './$types';

	let { data }: PageProps = $props();
</script>

<svelte:head>
	<title>Dokkai - Membaca - Gakkobit</title>
	<meta
		name="description"
		content="Latih pemahaman bacaan bahasa Jepang (Dokkai) dengan furigana interaktif, popup arti kata, audio, dan soal pemahaman."
	/>
</svelte:head>

<ReadingListView
	items={data.items}
	meta={data.meta}
	activeLevels={data.activeLevels}
	selectedLevel={data.selectedLevel}
	initialSearch={data.initialSearch}
	loadError={data.loadError}
/>
