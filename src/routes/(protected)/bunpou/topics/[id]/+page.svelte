<script lang="ts">
	import GrammarTopicDetailView from '$features/grammar/presentation/views/grammar-topic-detail-view.svelte';
	import type { PageProps } from './$types';

	let { data }: PageProps = $props();
</script>

<svelte:head>
	<title>{data.topic.title} | Bunpou - Gakkobit</title>
	<meta name="description" content={data.topic.description || `Bab tata bahasa ${data.topic.title}.`} />
</svelte:head>

<GrammarTopicDetailView topic={data.topic} />
