<script lang="ts">
	import ReadingAdminEditorView from '$features/reading/presentation/views/reading-admin-editor-view.svelte';
	import type { PageProps } from './$types';

	let { data }: PageProps = $props();
</script>

<svelte:head>
	<title>{data.detail ? `Edit Bacaan ${data.detail.title}` : 'Buat Bacaan Dokkai'} | Admin - Gakkobit</title>
	<meta name="description" content="Editor bacaan Dokkai, anotasi Kagome, dan soal pemahaman." />
</svelte:head>

<ReadingAdminEditorView detail={data.detail} nextOrder={data.nextOrder} />
