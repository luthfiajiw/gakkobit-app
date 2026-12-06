<script lang="ts">
	import GrammarPointDetailView from '$features/grammar/presentation/views/grammar-point-detail-view.svelte';
	import type { PageProps } from './$types';

	let { data }: PageProps = $props();
</script>

<svelte:head>
	<title>{data.detail.pattern} ({data.detail.meaning_short}) | Bunpou - Gakkobit</title>
	<meta
		name="description"
		content={`Pelajari pola tata bahasa ${data.detail.pattern}: ${data.detail.meaning_short}.`}
	/>
</svelte:head>

<GrammarPointDetailView detail={data.detail} />
