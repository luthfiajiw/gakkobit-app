<script lang="ts">
	import KanjiAdminEditorView from '$features/kanji/presentation/views/kanji-admin-editor-view.svelte';
	import type { PageProps } from './$types';

	let { data }: PageProps = $props();
</script>

<svelte:head>
	<title>Edit Kanji {data.detail.character} | Admin - Gakkobit</title>
	<meta name="description" content="Edit detail kanji, arti Indonesia, contoh kata, dan publikasi." />
</svelte:head>

<KanjiAdminEditorView detail={data.detail} radicals={data.radicals} />
