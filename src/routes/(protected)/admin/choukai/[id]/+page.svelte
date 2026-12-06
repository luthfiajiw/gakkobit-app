<script lang="ts">
	import ListeningAdminEditorView from '$features/listening/presentation/views/listening-admin-editor-view.svelte';
	import type { PageData } from './$types';

	let { data }: { data: PageData } = $props();
</script>

<svelte:head>
	<title>{data.detail ? `Edit ${data.detail.title}` : 'Tambah Set Choukai'} — Admin Gakkobit</title>
</svelte:head>

<ListeningAdminEditorView
	detail={data.detail}
	nextOrder={data.nextOrder}
	voices={data.voices}
/>
