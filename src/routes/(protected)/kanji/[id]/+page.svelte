<script lang="ts">
	import KanjiDetailView from '$features/kanji/presentation/views/kanji-detail-view.svelte';
	import type { PageProps } from './$types';

	let { data }: PageProps = $props();
</script>

<svelte:head>
	<title>Kanji {data.detail.character} ({data.detail.meanings_id[0] ?? ''}) - Gakkobit</title>
	<meta
		name="description"
		content={`Pelajari kanji ${data.detail.character}: arti, bacaan onyomi/kunyomi, animasi urutan goresan, latihan menulis, dan contoh kata.`}
	/>
</svelte:head>

<KanjiDetailView detail={data.detail} />
