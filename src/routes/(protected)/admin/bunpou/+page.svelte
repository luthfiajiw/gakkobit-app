<script lang="ts">
	import GrammarAdminView from '$features/grammar/presentation/views/grammar-admin-view.svelte';
	import type { PageProps } from './$types';

	let { data }: PageProps = $props();
</script>

<svelte:head>
	<title>Bunpou | Admin - Gakkobit</title>
	<meta name="description" content="Kelola bab dan pola tata bahasa (Bunpou) di Gakkobit." />
</svelte:head>

<GrammarAdminView
	tab={data.tab}
	topics={data.topics}
	topicsMeta={data.topicsMeta}
	selectedTopic={data.selectedTopic}
	points={data.points}
	pointsMeta={data.pointsMeta}
/>
