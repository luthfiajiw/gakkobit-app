<script lang="ts">
	import type { JlptNarabekaeSlots } from '../../domain/entities/jlpt.entity';
	import { Star } from '@lucide/svelte';

	interface Props {
		slots: JlptNarabekaeSlots;
		starAnswerLabel?: string;
	}

	let { slots, starAnswerLabel = '' }: Props = $props();

	const indices = [0, 1, 2, 3] as const;
</script>

<div
	class="rounded-xl border border-amber-200/80 bg-amber-50/50 p-4 dark:border-amber-900/60 dark:bg-amber-950/20"
	data-jlpt-narabekae
>
	<p
		class="mb-2 flex items-center gap-1.5 text-xs font-semibold text-amber-800 dark:text-amber-300"
	>
		<Star class="size-3.5 fill-amber-500 text-amber-500" aria-hidden="true" />
		Pilih frasa yang menempati posisi ★ setelah kalimat disusun dengan benar:
	</p>
	<div
		class="flex flex-wrap items-center gap-2 text-base leading-loose font-medium text-foreground"
	>
		{#if slots.prefix}
			<span>{slots.prefix}</span>
		{/if}
		{#each indices as idx (idx)}
			{#if idx === slots.star_slot}
				<span
					class="inline-flex min-w-20 items-center justify-center gap-1 rounded-lg border-2 border-amber-500 bg-amber-100 px-3 py-0.5 text-sm font-bold text-amber-900 dark:bg-amber-900/50 dark:text-amber-100"
					aria-label="Posisi bintang"
				>
					<Star class="size-3.5 fill-amber-500 text-amber-500" aria-hidden="true" />
					{starAnswerLabel || '★'}
				</span>
			{:else}
				<span
					class="inline-flex min-w-16 items-center justify-center rounded-lg border-b-2 border-foreground/40 bg-background/80 px-3 py-0.5 text-sm text-muted-foreground"
					aria-hidden="true"
				>
					___
				</span>
			{/if}
		{/each}
		{#if slots.suffix}
			<span>{slots.suffix}</span>
		{/if}
	</div>
</div>
