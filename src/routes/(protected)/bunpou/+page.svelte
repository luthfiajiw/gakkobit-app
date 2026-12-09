<script lang="ts">
	import GrammarTopicsView from '$features/grammar/presentation/views/grammar-topics-view.svelte';
	import type { PageProps } from './$types';

	let { data }: PageProps = $props();
</script>

<svelte:head>
	<title>Bunpou - Tata Bahasa - Gakkobit</title>
	<meta
		name="description"
		content="Pelajari pola tata bahasa Jepang (Bunpou) berdasarkan level JLPT dengan contoh, latihan, dan SRS di Gakkobit."
	/>
</svelte:head>

<GrammarTopicsView
	topics={data.topics}
	activeLevels={data.activeLevels}
	selectedLevel={data.selectedLevel}
	initialSearch={data.initialSearch}
	loadError={data.loadError}
/>
