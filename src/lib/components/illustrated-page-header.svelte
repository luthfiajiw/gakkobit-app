<script lang="ts">
	import type { Snippet } from 'svelte';

	let {
		title,
		image,
		description,
		aside
	}: {
		title: string;
		image: string;
		description?: Snippet;
		aside?: Snippet;
	} = $props();
</script>

<header
	class="@container relative overflow-hidden rounded-2xl border border-amber-200 bg-linear-to-r from-amber-100 via-amber-50 to-card dark:border-amber-900/70 dark:from-amber-950/80 dark:via-amber-950/30"
>
	<div
		aria-hidden="true"
		class="pointer-events-none absolute inset-0 mask-r-from-0% mask-r-to-50% bg-seigaiha bg-size-[36px_18px]"
	></div>
	<div
		class="relative flex flex-col gap-4 p-4 @2xl:flex-row @2xl:items-center @2xl:justify-between @2xl:px-7 @2xl:py-5"
	>
		<div class="flex items-center gap-3 @2xl:gap-5">
			<img src={image} alt="" class="w-20 shrink-0 object-contain @2xl:w-24 @3xl:w-28" />
			<div>
				<h1 class="text-2xl font-extrabold tracking-tight @2xl:text-3xl">{title}</h1>
				{#if description}
					<p class="mt-1 text-sm text-pretty text-muted-foreground @2xl:text-base">
						{@render description()}
					</p>
				{/if}
			</div>
		</div>
		{@render aside?.()}
	</div>
</header>
