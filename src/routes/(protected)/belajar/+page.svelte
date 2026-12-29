<script lang="ts">
	import BackLink from '$lib/components/back-link.svelte';
	import BelajarHubView from '$features/belajar/presentation/views/belajar-hub-view.svelte';
	import Path from '$features/belajar/presentation/views/belajar-path-view.svelte';
	import Practice from '$features/belajar/presentation/views/belajar-practice-view.svelte';
	import { resolve } from '$app/paths';
	import type { PageProps } from './$types';
	let { data }: PageProps = $props();
</script>

<svelte:head>
	<title>Belajar - Gakkobit</title>
	<meta
		name="description"
		content="Pusat modul belajar bahasa Jepang Gakkobit: Kotoba, Kanji, Bunpou, Dokkai, Choukai, dan Shadowing."
	/>
</svelte:head>

{#if data.disabled}
	<BelajarHubView />
{:else if data.error}
	<div class="space-y-6 p-4 pb-6 sm:p-6 sm:pb-8">
		<BackLink href={resolve('/belajar')} label="Kembali ke jalur belajar" />
		<p role="alert">{data.error}</p>
	</div>
{:else if data.path}
	{#if data.library}
		<BelajarHubView library counts={data.counts} path={data.path} enforced={data.enforced} />
	{:else if data.detail}
		{#key data.detail.id}
			<Practice initial={data.detail} celebrate={data.celebrate} />
		{/key}
	{:else}
		{#key data.path.course_id}
			<Path
				path={data.path}
				xp={data.xp}
				today={data.today}
				due={data.srsSummary?.due_count ?? 0}
				celebrate={data.celebrate}
				focus={data.focus}
			/>
		{/key}
	{/if}
{/if}
