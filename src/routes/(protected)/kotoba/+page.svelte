<script lang="ts">
	import KotobaView from '$features/kotoba/presentation/views/kotoba-view.svelte';
	import type { PageProps } from './$types';

	let { data }: PageProps = $props();
</script>

<svelte:head>
	<title>Kotoba - Kosakata - Gakkobit</title>
	<meta
		name="description"
		content="Pelajari kosakata bahasa Jepang berdasarkan level JLPT dengan furigana, contoh kalimat, audio, dan review SRS di Gakkobit."
	/>
</svelte:head>

<KotobaView
	topics={data.topics}
	meta={data.meta}
	activeLevels={data.activeLevels}
	selectedLevel={data.selectedLevel}
	selectedCategory={data.selectedCategory}
	selectedSort={data.selectedSort}
	initialSearch={data.initialSearch}
	loadError={data.loadError}
/>
