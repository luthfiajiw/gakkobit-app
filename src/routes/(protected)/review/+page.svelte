<script lang="ts">
	import SrsReviewView from '$features/srs/presentation/views/srs-review-view.svelte';
	import type { PageProps } from './$types';

	let { data }: PageProps = $props();
</script>

<svelte:head>
	<title>Review Kotoba - Gakkobit</title>
	<meta name="description" content="Sesi review flashcard SRS Gakkobit." />
</svelte:head>

<SrsReviewView
	initialSession={data.session}
	initialSummary={data.summary}
	loadError={data.loadError}
/>
