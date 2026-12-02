<script lang="ts">
	import { Badge } from '$lib/components/ui/badge/index.js';
	import * as Card from '$lib/components/ui/card/index.js';
	import { Separator } from '$lib/components/ui/separator/index.js';
	import type { ActivityHeatmap } from '$features/activity/domain/entities/activity.entity';
	import { cn } from '$lib/utils.js';
	import {
		buildHeatmapGrid,
		formatHeatmapTooltip,
		type HeatmapCell,
		type HeatmapIntensity
	} from '../models/dashboard-heatmap.model';
	import { CalendarDays, Snowflake, Zap } from 'lucide-svelte';

	interface Props {
		heatmap: ActivityHeatmap | null;
	}

	let { heatmap }: Props = $props();

	const grid = $derived(buildHeatmapGrid(heatmap));
	let hoveredCell = $state<HeatmapCell | null>(null);

	const monthLabelByWeek = $derived.by(() => {
		const map = new Map<number, string>();
		for (const item of grid.monthLabels) {
			map.set(item.weekIndex, item.label);
		}
		return map;
	});

	const activeTooltip = $derived(hoveredCell ? formatHeatmapTooltip(hoveredCell) : null);

	function cellColorClass(intensity: HeatmapIntensity): string {
		switch (intensity) {
			case 'frozen':
				return 'bg-sky-500 border-sky-600/30 dark:bg-sky-400 dark:border-sky-300/30';
			case 4:
				return 'bg-kelp-900 border-kelp-950/20 dark:bg-emerald-400';
			case 3:
				return 'bg-kelp-700 border-kelp-800/20 dark:bg-emerald-500';
			case 2:
				return 'bg-kelp-500 border-kelp-600/20 dark:bg-emerald-600';
			case 1:
				return 'bg-kelp-300 border-kelp-400/30 dark:bg-emerald-800';
			default:
				return 'bg-muted/80 border-border/50 dark:bg-muted/50';
		}
	}

	const DAY_LABELS: { row: number; label: string }[] = [
		{ row: 1, label: 'Sen' },
		{ row: 3, label: 'Rab' },
		{ row: 5, label: 'Jum' }
	];
</script>

<Card.Root>
	<Card.Header>
		<div class="flex flex-wrap items-start justify-between gap-3">
			<div class="flex items-start gap-3">
				<span
					class="inline-flex size-10 shrink-0 items-center justify-center rounded-xl bg-secondary text-primary"
				>
					<CalendarDays class="size-5" aria-hidden="true" />
				</span>
				<div class="flex flex-col gap-0.5">
					<Card.Title class="text-base font-bold sm:text-lg">Aktivitas 365 Hari Terakhir</Card.Title>
					<Card.Description class="text-xs">
						Setiap kotak mewakili satu hari belajar berdasarkan XP harian dan status streak freeze.
					</Card.Description>
				</div>
			</div>

			<div class="flex flex-wrap items-center gap-2">
				<Badge variant="secondary" class="h-auto px-3 py-1 text-xs font-semibold tabular-nums">
					{grid.totalActiveDays} hari aktif
				</Badge>
				<Badge
					variant="outline"
					class="h-auto gap-1 border-amber-300 bg-amber-100/80 px-3 py-1 text-xs font-semibold text-amber-900 tabular-nums dark:border-amber-800 dark:bg-amber-950/50 dark:text-amber-200"
				>
					<Zap class="size-3.5 text-amber-600 dark:text-amber-400" aria-hidden="true" />
					{grid.totalXp} XP
				</Badge>
				{#if grid.totalFrozenDays > 0}
					<Badge
						variant="outline"
						class="h-auto gap-1 border-sky-300 bg-sky-50 px-3 py-1 text-xs font-semibold text-sky-700 tabular-nums dark:border-sky-800 dark:bg-sky-950/40 dark:text-sky-300"
					>
						<Snowflake class="size-3.5" aria-hidden="true" />
						{grid.totalFrozenDays} freeze
					</Badge>
				{/if}
			</div>
		</div>
	</Card.Header>

	<Card.Content>
		{#if grid.weeks.length === 0}
			<div
				class="rounded-xl border border-dashed px-4 py-8 text-center text-sm text-muted-foreground"
			>
				Data heatmap aktivitas belum tersedia saat ini.
			</div>
		{:else}
			<div class="w-full overflow-x-auto px-0.5 pt-0.5 pb-1">
				<div class="flex w-full min-w-[640px] flex-col gap-1.5">
					<div class="flex items-center gap-2 text-[11px] font-medium text-muted-foreground">
						<span class="w-6 shrink-0" aria-hidden="true"></span>
						<div
							class="grid flex-1 gap-[3px]"
							style:grid-template-columns={`repeat(${grid.weeks.length}, minmax(0.6875rem, 1fr))`}
						>
							{#each grid.weeks as _week, weekIndex (weekIndex)}
								<span class="w-0 overflow-visible whitespace-nowrap">
									{monthLabelByWeek.get(weekIndex) ?? ''}
								</span>
							{/each}
						</div>
					</div>

					<div class="flex items-stretch gap-2">
						<div
							class="grid w-6 shrink-0 grid-rows-7 gap-[3px] text-[11px] leading-none text-muted-foreground"
						>
							{#each Array.from({ length: 7 }, (_, i) => i) as row (row)}
								{@const label = DAY_LABELS.find((item) => item.row === row)?.label ?? ''}
								<span class="flex items-center">{label}</span>
							{/each}
						</div>

						<div
							class="grid flex-1 gap-[3px]"
							style:grid-template-columns={`repeat(${grid.weeks.length}, minmax(0.6875rem, 1fr))`}
							role="grid"
							aria-label="Heatmap aktivitas belajar 365 hari"
						>
							{#each grid.weeks as week, weekIndex (weekIndex)}
								<div class="grid grid-rows-7 gap-[3px]" role="row">
									{#each week as cell, dayIndex (`${weekIndex}-${dayIndex}`)}
										{#if cell.date}
											{@const tooltip = formatHeatmapTooltip(cell)}
											<button
												type="button"
												title={tooltip}
												aria-label={tooltip}
												onmouseenter={() => (hoveredCell = cell)}
												onfocus={() => (hoveredCell = cell)}
												onclick={() => (hoveredCell = cell)}
												class={cn(
													'aspect-square w-full rounded-[3px] border transition-transform hover:scale-125 focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none',
													cellColorClass(cell.intensity),
													hoveredCell?.date === cell.date && 'ring-2 ring-foreground/40'
												)}
											></button>
										{:else}
											<span class="aspect-square w-full" aria-hidden="true"></span>
										{/if}
									{/each}
								</div>
							{/each}
						</div>
					</div>
				</div>
			</div>
		{/if}
	</Card.Content>

	{#if grid.weeks.length > 0}
		<Card.Footer class="flex-col items-stretch gap-3">
			<Separator />
			<div class="flex flex-wrap items-center justify-between gap-3 text-xs">
				<p class="min-h-4 font-medium text-foreground tabular-nums" aria-live="polite">
					{#if activeTooltip}
						{activeTooltip}
					{:else}
						<span class="font-normal text-muted-foreground">
							Arahkan kursor atau klik kotak untuk melihat detail aktivitas harian.
						</span>
					{/if}
				</p>

				<div class="flex flex-wrap items-center gap-4 text-xs text-muted-foreground">
					<div class="flex items-center gap-1.5">
						<span>Sedikit</span>
						<span
							class="size-3 rounded-[3px] border border-border/50 bg-muted/80"
							aria-hidden="true"
						></span>
						<span
							class="size-3 rounded-[3px] border border-kelp-400/30 bg-kelp-300 dark:bg-emerald-800"
							aria-hidden="true"
						></span>
						<span
							class="size-3 rounded-[3px] border border-kelp-600/20 bg-kelp-500 dark:bg-emerald-600"
							aria-hidden="true"
						></span>
						<span
							class="size-3 rounded-[3px] border border-kelp-800/20 bg-kelp-700 dark:bg-emerald-500"
							aria-hidden="true"
						></span>
						<span
							class="size-3 rounded-[3px] border border-kelp-950/20 bg-kelp-900 dark:bg-emerald-400"
							aria-hidden="true"
						></span>
						<span>Banyak</span>
					</div>
					<div class="flex items-center gap-1.5">
						<span
							class="size-3 rounded-[3px] border border-sky-600/30 bg-sky-500 dark:bg-sky-400"
							aria-hidden="true"
						></span>
						<span>Streak Freeze</span>
					</div>
				</div>
			</div>
		</Card.Footer>
	{/if}
</Card.Root>
