<script lang="ts">
	import type { SrsPreviewIntervals, SrsRating } from '../../domain/entities/srs.entity';
	import { cn } from '$lib/utils.js';
	import { LoaderCircle } from '@lucide/svelte';

	interface Props {
		intervals: SrsPreviewIntervals;
		disabled?: boolean;
		submittingRating?: SrsRating | null;
		onRate: (rating: SrsRating) => void;
	}

	let { intervals, disabled = false, submittingRating = null, onRate }: Props = $props();

	const options = $derived<
		{
			rating: SrsRating;
			key: string;
			label: string;
			interval: string;
			toneClass: string;
		}[]
	>([
		{
			rating: 1,
			key: '1',
			label: 'Lagi',
			interval: intervals.again.label,
			toneClass:
				'border-red-200 bg-red-50/70 text-red-700 hover:border-red-400 hover:bg-red-100/80 dark:border-red-900 dark:bg-red-950/40 dark:text-red-300 dark:hover:bg-red-950/70'
		},
		{
			rating: 2,
			key: '2',
			label: 'Sulit',
			interval: intervals.hard.label,
			toneClass:
				'border-amber-200 bg-amber-50/70 text-amber-800 hover:border-amber-400 hover:bg-amber-100/80 dark:border-amber-900 dark:bg-amber-950/40 dark:text-amber-300 dark:hover:bg-amber-950/70'
		},
		{
			rating: 3,
			key: '3',
			label: 'Bagus',
			interval: intervals.good.label,
			toneClass:
				'border-emerald-200 bg-emerald-50/70 text-emerald-800 hover:border-emerald-400 hover:bg-emerald-100/80 dark:border-emerald-900 dark:bg-emerald-950/40 dark:text-emerald-300 dark:hover:bg-emerald-950/70'
		},
		{
			rating: 4,
			key: '4',
			label: 'Mudah',
			interval: intervals.easy.label,
			toneClass:
				'border-sky-200 bg-sky-50/70 text-sky-800 hover:border-sky-400 hover:bg-sky-100/80 dark:border-sky-900 dark:bg-sky-950/40 dark:text-sky-300 dark:hover:bg-sky-950/70'
		}
	]);
</script>

<div class="flex flex-col gap-2">
	<div class="grid grid-cols-2 gap-3 sm:grid-cols-4" role="group" aria-label="Nilai ingatan Anda">
		{#each options as option (option.rating)}
			<button
				type="button"
				disabled={disabled}
				onclick={() => onRate(option.rating)}
				class={cn(
					'flex flex-col items-center justify-center gap-1 rounded-lg border-2 px-3 py-3.5 text-center transition focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none disabled:pointer-events-none disabled:opacity-60',
					option.toneClass
				)}
			>
				<div class="flex items-center gap-1.5">
					<kbd
						class="hidden rounded border border-current/25 bg-background/70 px-1.5 py-0.5 font-mono text-[10px] leading-none font-semibold sm:inline"
					>
						{option.key}
					</kbd>
					{#if submittingRating === option.rating}
						<LoaderCircle class="size-4 animate-spin" />
					{/if}
					<span class="text-sm font-bold sm:text-base">{option.label}</span>
				</div>
				<span class="text-xs font-medium opacity-85">{option.interval}</span>
			</button>
		{/each}
	</div>
	<p class="hidden text-center text-xs text-muted-foreground sm:block">
		Gunakan tombol <kbd class="rounded border bg-muted px-1 py-0.5 font-mono text-[10px]">1</kbd>–<kbd
			class="rounded border bg-muted px-1 py-0.5 font-mono text-[10px]">4</kbd
		> untuk menilai lebih cepat.
	</p>
</div>
