<script lang="ts">
	import ListeningAttemptView from '$features/listening/presentation/views/listening-attempt-view.svelte';
	import type { PageData } from './$types';

	let { data }: { data: PageData } = $props();
</script>

<svelte:head>
	<title>{data.overview.title} — Choukai — Gakkobit</title>
</svelte:head>

<ListeningAttemptView overview={data.overview} />
