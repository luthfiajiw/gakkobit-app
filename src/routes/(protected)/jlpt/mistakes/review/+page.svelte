<script lang="ts">
	import JlptMistakeReviewView from '$features/jlpt/presentation/views/jlpt-mistake-review-view.svelte';
	import type { PageProps } from './$types';

	let { data }: PageProps = $props();
</script>

<svelte:head>
	<title>Sesi Review Kuis - Bank Soal Salah Gakkobit</title>
</svelte:head>

<JlptMistakeReviewView session={data.session} />
