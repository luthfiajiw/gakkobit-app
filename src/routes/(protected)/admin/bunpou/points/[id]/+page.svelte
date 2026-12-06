<script lang="ts">
	import GrammarAdminPointEditorView from '$features/grammar/presentation/views/grammar-admin-point-editor-view.svelte';
	import type { PageProps } from './$types';

	let { data }: PageProps = $props();
</script>

<svelte:head>
	<title>{data.point ? `Edit Pola ${data.point.pattern}` : 'Buat Pola Bunpou'} | Admin - Gakkobit</title>
	<meta name="description" content="Editor pola tata bahasa, rumus koneksi, penjelasan HTML, dan contoh kalimat." />
</svelte:head>

<GrammarAdminPointEditorView
	point={data.point}
	topics={data.topics}
	allPoints={data.allPoints}
/>
