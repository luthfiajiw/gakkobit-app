<script lang="ts">
	import KotobaView from '$features/kotoba/presentation/views/kotoba-view.svelte';
	import type { PageProps } from './$types';

	let { data }: PageProps = $props();
</script>

<svelte:head>
	<title>Kotoba - Kosakata - Gakkobit</title>
	<meta
		name="description"
		content="Pelajari kosakata bahasa Jepang berdasarkan level JLPT N5–N1 dengan furigana, contoh kalimat, audio, dan review SRS di Gakkobit."
	/>
</svelte:head>

<KotobaView
	topics={data.topics}
	meta={data.meta}
	selectedLevel={data.selectedLevel}
	selectedCategory={data.selectedCategory}
	selectedSort={data.selectedSort}
	initialSearch={data.initialSearch}
	loadError={data.loadError}
/>
