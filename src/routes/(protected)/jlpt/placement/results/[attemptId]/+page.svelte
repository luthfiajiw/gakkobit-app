<script lang="ts">
	import { resolve } from '$app/paths';
	import { Button } from '$lib/components/ui/button/index.js';
	import JlptPlacementResultCard from '$features/jlpt/presentation/components/jlpt-placement-result-card.svelte';
	import BackLink from '$lib/components/back-link.svelte';
	import type { PageProps } from './$types';

	let { data }: PageProps = $props();
</script>

<svelte:head>
	<title>Hasil Placement Test - Gakkobit</title>
</svelte:head>

<div class="mx-auto flex flex-col gap-6 p-4 pb-6 sm:p-6 sm:pb-8">
	<BackLink href={resolve('/jlpt/placement')} label="Kembali ke Placement Test" />

	{#if data.attempt.result}
		<JlptPlacementResultCard result={data.attempt.result} />
	{:else}
		<div
			class="rounded-xl border border-border bg-card p-6 text-center text-sm text-muted-foreground"
		>
			Placement Test ini belum selesai.
			<div class="mt-3">
				<Button href={resolve('/jlpt/placement')}>Lanjutkan Placement Test</Button>
			</div>
		</div>
	{/if}
</div>
