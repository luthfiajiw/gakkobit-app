<script lang="ts">
	import JlptMistakesView from '$features/jlpt/presentation/views/jlpt-mistakes-view.svelte';
	import type { PageProps } from './$types';

	let { data }: PageProps = $props();
</script>

<svelte:head>
	<title>Bank Soal Salah - Persiapan JLPT Gakkobit</title>
</svelte:head>

<JlptMistakesView
	counts={data.counts}
	items={data.items}
	meta={data.meta}
	filters={data.filters}
	loadError={data.loadError}
/>
