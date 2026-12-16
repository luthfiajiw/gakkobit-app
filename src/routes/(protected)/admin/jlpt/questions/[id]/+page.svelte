<script lang="ts">
	import JlptAdminQuestionEditorView from '$features/jlpt/presentation/views/jlpt-admin-question-editor-view.svelte';
	import type { PageProps } from './$types';

	let { data }: PageProps = $props();
</script>

<svelte:head>
	<title>{data.detail ? 'Edit Soal JLPT' : 'Tambah Soal JLPT'} - Admin Gakkobit</title>
</svelte:head>

<JlptAdminQuestionEditorView
	detail={data.detail}
	voices={data.voices}
	stimulusGroups={data.stimulusGroups}
/>
