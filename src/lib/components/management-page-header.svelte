<script lang="ts">
	import type { Snippet } from 'svelte';
	import { cn } from '$lib/utils';
	let {
		title,
		description,
		children,
		actions,
		class: className
	}: {
		title: string;
		description?: string;
		children?: Snippet;
		actions?: Snippet;
		class?: string;
	} = $props();
</script>

<header class={cn('flex flex-wrap items-center justify-between', className)}>
	<div class="flex min-w-0 items-center gap-2">
		<div class="min-w-0 space-y-1">
			<h1 class="text-2xl font-bold tracking-tight text-foreground sm:text-3xl">{title}</h1>
			{#if description}
				<p class="text-sm text-muted-foreground">{description}</p>
			{/if}
			{@render children?.()}
		</div>
	</div>
	{#if actions}
		<div class="flex flex-wrap items-center gap-2">{@render actions()}</div>
	{/if}
</header>
