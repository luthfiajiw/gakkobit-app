<script lang="ts">
	import KanjiListView from '$features/kanji/presentation/views/kanji-list-view.svelte';
	import type { PageProps } from './$types';

	let { data }: PageProps = $props();
</script>

<svelte:head>
	<title>Kanji - Gakkobit</title>
	<meta
		name="description"
		content="Pelajari kanji bahasa Jepang per level JLPT dengan animasi urutan goresan, latihan menulis, dan review SRS di Gakkobit."
	/>
</svelte:head>

<KanjiListView
	items={data.items}
	meta={data.meta}
	sets={data.sets}
	activeLevels={data.activeLevels}
	selectedLevel={data.selectedLevel}
	initialSearch={data.initialSearch}
	loadError={data.loadError}
/>
