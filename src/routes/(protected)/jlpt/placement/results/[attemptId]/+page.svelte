<script lang="ts">
	import { resolve } from '$app/paths';
	import { Button } from '$lib/components/ui/button/index.js';
	import JlptPlacementResultCard from '$features/jlpt/presentation/components/jlpt-placement-result-card.svelte';
	import { ArrowLeft } from '@lucide/svelte';
	import type { PageProps } from './$types';

	let { data }: PageProps = $props();
</script>

<svelte:head>
	<title>Hasil Placement Test - Gakkobit</title>
</svelte:head>

<div class="mx-auto flex max-w-5xl flex-col gap-6 px-4 py-6 sm:px-6 sm:py-8 lg:px-8">
	<div>
		<Button
			variant="ghost"
			size="sm"
			href={resolve('/jlpt/placement')}
			class="-ml-2 gap-1.5 text-muted-foreground"
		>
			<ArrowLeft class="size-4" />
			Kembali ke Placement Test
		</Button>
	</div>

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
