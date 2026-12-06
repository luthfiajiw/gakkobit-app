<script lang="ts">
	import GrammarAdminTopicEditorView from '$features/grammar/presentation/views/grammar-admin-topic-editor-view.svelte';
	import type { PageProps } from './$types';

	let { data }: PageProps = $props();
</script>

<svelte:head>
	<title>{data.topic ? `Edit Bab ${data.topic.title}` : 'Buat Bab Bunpou'} | Admin - Gakkobit</title>
	<meta name="description" content="Editor bab tata bahasa (Bunpou) Gakkobit." />
</svelte:head>

<GrammarAdminTopicEditorView topic={data.topic} nextOrder={data.nextOrder} />
