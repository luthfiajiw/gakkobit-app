<script lang="ts">
	import type { Snippet } from 'svelte';

	let {
		title,
		image,
		children,
		aside
	}: {
		title: string;
		image?: string;
		children: Snippet;
		aside?: Snippet;
	} = $props();
</script>

<header class="@container">
	<div class="flex flex-col gap-4 @2xl:flex-row @2xl:items-center @2xl:justify-between">
		<div>
			<div class="flex items-center gap-3">
				<h1
					class="text-2xl leading-snug font-bold tracking-tight text-balance text-foreground sm:text-3xl lg:text-4xl"
				>
					{title}
				</h1>
				{#if image}<img src={image} alt="" class="size-9 object-contain" />{/if}
			</div>
			<p class="text-sm text-pretty text-muted-foreground sm:text-base">{@render children()}</p>
		</div>
		{@render aside?.()}
	</div>
</header>
