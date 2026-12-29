<script lang="ts">
	import { resolve } from '$app/paths';
	import { BookBookmark, ChartColumn, Compass, ClipboardList } from '@lucide/svelte';

	const links = [
		{ href: '/jlpt', label: 'Simulasi JLPT', icon: ClipboardList },
		{ href: '/jlpt/placement', label: 'Placement Test', icon: Compass },
		{ href: '/jlpt/mistakes', label: 'Bank Soal Salah', icon: BookBookmark },
		{ href: '/jlpt/analysis', label: 'Analisis Kelemahan', icon: ChartColumn }
	] as const;

	let { current }: { current: (typeof links)[number]['href'] } = $props();
</script>

<nav aria-label="Persiapan JLPT" class="@container">
	<div class="grid grid-cols-2 gap-1 rounded-xl border bg-muted/50 p-1 @2xl:grid-cols-4">
		{#each links as link (link.href)}
			{@const Icon = link.icon}
			<a
				href={resolve(link.href)}
				aria-current={current === link.href ? 'page' : undefined}
				class="flex min-h-11 items-center justify-center gap-2 rounded-lg px-2 py-2 text-center text-xs font-semibold transition-colors focus-visible:ring-2 focus-visible:ring-ring @xl:text-sm {current ===
				link.href
					? 'bg-primary text-primary-foreground shadow-sm'
					: 'text-muted-foreground hover:bg-background hover:text-foreground'}"
			>
				<Icon class="size-4 shrink-0" aria-hidden="true" />
				{link.label}
			</a>
		{/each}
	</div>
</nav>
