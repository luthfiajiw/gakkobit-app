<script lang="ts">
	import KanjiAdminView from '$features/kanji/presentation/views/kanji-admin-view.svelte';
	import type { PageProps } from './$types';

	let { data }: PageProps = $props();
</script>

<svelte:head>
	<title>Kanji | Admin - Gakkobit</title>
	<meta name="description" content="Kelola data kanji, terjemahan Indonesia, dan publikasi." />
</svelte:head>

<KanjiAdminView items={data.items} meta={data.meta} />
