<script lang="ts">
	import { navigating } from '$app/state';
	import './layout.css';
	import favicon from '$lib/assets/favicon.ico';
	import '@fontsource-variable/inter/opsz.css';
	import '@fontsource-variable/noto-sans-jp';
	import '@fontsource/kaisei-tokumin';

	let { children } = $props();
</script>

<svelte:head>
	<link rel="icon" type="image/x-icon" href={favicon} />
</svelte:head>

{#if navigating.to}
	<div
		class="fixed inset-x-0 top-0 z-50 h-0.5 overflow-hidden bg-primary/15"
		role="progressbar"
		aria-label="Memuat halaman"
	>
		<div
			class="h-full w-[45%] animate-route-progress bg-primary motion-reduce:w-full motion-reduce:animate-none"
		></div>
	</div>
{/if}
{@render children?.()}
