<script lang="ts">
	import KanjiAdminRadicalsView from '$features/kanji/presentation/views/kanji-admin-radicals-view.svelte';
	import type { PageProps } from './$types';

	let { data }: PageProps = $props();
</script>

<svelte:head>
	<title>Radikal Kangxi | Admin - Gakkobit</title>
	<meta name="description" content="Kelola nama bahasa Indonesia untuk 214 radikal Kangxi." />
</svelte:head>

<KanjiAdminRadicalsView radicals={data.radicals} />
