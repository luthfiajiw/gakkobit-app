<script lang="ts">
	import { Badge } from '$lib/components/ui/badge/index.js';
	import * as Card from '$lib/components/ui/card/index.js';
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
				return 'bg-sky-400 border-sky-500/40 dark:bg-sky-500 dark:border-sky-400/40';
			case 4:
				return 'bg-emerald-600 border-emerald-700/20 dark:bg-emerald-400';
			case 3:
				return 'bg-emerald-500 border-emerald-600/20 dark:bg-emerald-500';
			case 2:
				return 'bg-emerald-400 border-emerald-500/20 dark:bg-emerald-600';
			case 1:
				return 'bg-emerald-200 border-emerald-300/40 dark:bg-emerald-800';
			default:
				return 'bg-muted/80 border-border/60 dark:bg-muted/50';
		}
	}

	const DAY_LABELS: { row: number; label: string }[] = [
		{ row: 1, label: 'Sen' },
		{ row: 3, label: 'Rab' },
		{ row: 5, label: 'Jum' }
	];
</script>

<Card.Root>
	<Card.Header class="pb-4">
		<div class="flex flex-wrap items-center justify-between gap-3">
			<div class="space-y-1">
				<div class="flex items-center gap-2">
					<CalendarDays class="size-5 text-primary" />
					<Card.Title class="text-base font-bold">Aktivitas 365 Hari Terakhir</Card.Title>
				</div>
				<Card.Description class="text-xs">
					Setiap kotak mewakili satu hari belajar berdasarkan XP harian dan status streak freeze.
				</Card.Description>
			</div>

			<div class="flex flex-wrap items-center gap-2">
				<Badge variant="secondary" class="text-xs font-semibold">
					{grid.totalActiveDays} hari aktif
				</Badge>
				<Badge variant="outline" class="gap-1 text-xs font-semibold">
					<Zap class="size-3 text-amber-500" />
					{grid.totalXp} XP
				</Badge>
				{#if grid.totalFrozenDays > 0}
					<Badge
						variant="outline"
						class="gap-1 border-sky-300 bg-sky-50 text-xs font-semibold text-sky-700 dark:border-sky-800 dark:bg-sky-950/40 dark:text-sky-300"
					>
						<Snowflake class="size-3" />
						{grid.totalFrozenDays} freeze
					</Badge>
				{/if}
			</div>
		</div>
	</Card.Header>

	<Card.Content class="flex flex-col gap-4">
		{#if grid.weeks.length === 0}
			<div class="rounded-xl border border-dashed px-4 py-8 text-center text-sm text-muted-foreground">
				Data heatmap aktivitas belum tersedia saat ini.
			</div>
		{:else}
			<div class="w-full overflow-x-auto px-0.5 pt-0.5 pb-2">
				<div class="flex w-full min-w-max flex-col gap-1.5">
					<!-- Month header row -->
					<div class="flex items-center gap-1.5 text-[10px] font-medium text-muted-foreground">
						<span class="w-6 shrink-0" aria-hidden="true"></span>
						<div
							class="grid flex-1 gap-[3px]"
							style:grid-template-columns={`repeat(${grid.weeks.length}, minmax(0.75rem, 1fr))`}
						>
							{#each grid.weeks as _week, weekIndex (weekIndex)}
								<span class="w-0 overflow-visible whitespace-nowrap">
									{monthLabelByWeek.get(weekIndex) ?? ''}
								</span>
							{/each}
						</div>
					</div>

					<!-- Weekday labels + Grid -->
					<div class="flex items-stretch gap-1.5">
						<div
							class="grid w-6 shrink-0 grid-rows-7 gap-[3px] text-[10px] leading-none text-muted-foreground"
						>
							{#each Array.from({ length: 7 }, (_, i) => i) as row (row)}
								{@const label = DAY_LABELS.find((item) => item.row === row)?.label ?? ''}
								<span class="flex items-center">{label}</span>
							{/each}
						</div>

						<div
							class="grid flex-1 gap-[3px]"
							style:grid-template-columns={`repeat(${grid.weeks.length}, minmax(0.75rem, 1fr))`}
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
													'aspect-square w-full rounded-[2.5px] border transition-transform hover:scale-125 focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none',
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

			<!-- Footer: Interactive Tooltip Readout + Legend -->
			<div class="flex flex-wrap items-center justify-between gap-3 border-t pt-3 text-xs">
				<p class="min-h-4 font-medium text-foreground" aria-live="polite">
					{#if activeTooltip}
						{activeTooltip}
					{:else}
						<span class="font-normal text-muted-foreground">
							Arahkan kursor atau klik kotak untuk melihat detail aktivitas harian.
						</span>
					{/if}
				</p>

				<div class="flex flex-wrap items-center gap-3 text-[11px] text-muted-foreground">
					<div class="flex items-center gap-1">
						<span>Sedikit</span>
						<span class="size-3 rounded-[2.5px] border bg-muted/80 border-border/60" aria-hidden="true"></span>
						<span class="size-3 rounded-[2.5px] border bg-emerald-200 border-emerald-300/40 dark:bg-emerald-800" aria-hidden="true"></span>
						<span class="size-3 rounded-[2.5px] border bg-emerald-400 border-emerald-500/20 dark:bg-emerald-600" aria-hidden="true"></span>
						<span class="size-3 rounded-[2.5px] border bg-emerald-500 border-emerald-600/20 dark:bg-emerald-500" aria-hidden="true"></span>
						<span class="size-3 rounded-[2.5px] border bg-emerald-600 border-emerald-700/20 dark:bg-emerald-400" aria-hidden="true"></span>
						<span>Banyak</span>
					</div>
					<div class="flex items-center gap-1">
						<span class="size-3 rounded-[2.5px] border bg-sky-400 border-sky-500/40 dark:bg-sky-500" aria-hidden="true"></span>
						<span>Streak Freeze</span>
					</div>
				</div>
			</div>
		{/if}
	</Card.Content>
</Card.Root>
