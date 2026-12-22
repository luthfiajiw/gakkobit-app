<script lang="ts">
	import BelajarHubView from '$features/belajar/presentation/views/belajar-hub-view.svelte';
	import Path from '$features/belajar/presentation/views/belajar-path-view.svelte';
	import Practice from '$features/belajar/presentation/views/belajar-practice-view.svelte';
	import { resolve } from '$app/paths';
	import type { Pathname } from '$app/types';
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
	<div class="mx-auto max-w-xl space-y-4 p-8">
		<p role="alert">{data.error}</p>
		<a class="underline" href={resolve('/belajar')}>Kembali ke jalur belajar</a>
	</div>
{:else if data.path}
	{#if data.library}
		<a
			class="mx-6 inline-block pt-4 font-semibold text-primary-ink"
			href={resolve(`/belajar?course=${data.path.course_id}` as Pathname)}
		>
			← Jalur Belajar
		</a>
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
