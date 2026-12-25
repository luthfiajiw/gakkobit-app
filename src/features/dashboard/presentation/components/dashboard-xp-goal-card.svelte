<script lang="ts">
	import { resolve } from '$app/paths';
	import { Badge } from '$lib/components/ui/badge/index.js';
	import * as Card from '$lib/components/ui/card/index.js';
	import { Separator } from '$lib/components/ui/separator/index.js';
	import type { ActivityTodaySummary } from '$features/activity/domain/entities/activity.entity';
	import { CircleCheck as CheckCircle2, Settings2, Zap } from '@lucide/svelte';

	interface Props {
		activity: ActivityTodaySummary | null;
	}

	let { activity }: Props = $props();

	const xpToday = $derived(activity?.xp_today ?? 0);
	const dailyGoal = $derived(activity?.daily_xp_goal ?? 20);
	const goalMet = $derived(activity?.goal_met ?? false);
	const percent = $derived(
		dailyGoal > 0 ? Math.min(100, Math.round((xpToday / dailyGoal) * 100)) : 0
	);
	const remainingXp = $derived(Math.max(0, dailyGoal - xpToday));

	const radius = 32;
	const circumference = 2 * Math.PI * radius;
	const strokeDashoffset = $derived(circumference - (percent / 100) * circumference);
</script>

<Card.Root>
	<Card.Header>
		<div class="flex items-center justify-between gap-2">
			<Card.Title class="text-base font-bold sm:text-lg">Target XP Harian</Card.Title>
			{#if goalMet}
				<Badge
					variant="outline"
					class="h-auto gap-1 border-emerald-300 bg-emerald-100/80 px-2.5 py-1 text-[11px] font-semibold text-emerald-900 dark:border-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-200"
					role="status"
				>
					<CheckCircle2 class="size-3 text-emerald-700 dark:text-emerald-400" aria-hidden="true" />
					Tercapai!
				</Badge>
			{:else}
				<Badge
					variant="outline"
					class="h-auto gap-1 border-amber-300 bg-amber-100/80 px-2.5 py-1 text-[11px] font-semibold text-amber-900 tabular-nums dark:border-amber-800 dark:bg-amber-950/50 dark:text-amber-200"
					role="status"
				>
					<Zap class="size-3 text-amber-600 dark:text-amber-400" aria-hidden="true" />
					{percent}%
				</Badge>
			{/if}
		</div>
	</Card.Header>

	<Card.Content>
		<div class="flex items-center gap-4">
			<div class="relative flex size-20 shrink-0 items-center justify-center">
				<svg
					class="size-20 -rotate-90"
					viewBox="0 0 80 80"
					role="img"
					aria-label={`Progres XP harian ${xpToday} dari ${dailyGoal} XP (${percent}%)`}
				>
					<circle
						cx="40"
						cy="40"
						r={radius}
						fill="none"
						stroke="currentColor"
						stroke-width="8"
						class="text-secondary"
					/>
					<circle
						cx="40"
						cy="40"
						r={radius}
						fill="none"
						stroke="currentColor"
						stroke-width="8"
						stroke-linecap="round"
						stroke-dasharray={circumference}
						stroke-dashoffset={strokeDashoffset}
						class={goalMet
							? 'text-emerald-600 transition-[stroke-dashoffset] duration-500 dark:text-emerald-400'
							: 'text-primary-ink transition-[stroke-dashoffset] duration-500'}
					/>
				</svg>
				<div class="absolute inset-0 flex flex-col items-center justify-center">
					<span class="font-mono text-sm font-bold text-foreground tabular-nums">{percent}%</span>
				</div>
			</div>

			<div class="flex min-w-0 flex-col gap-1">
				<div class="flex items-baseline gap-1.5">
					<span class="font-mono text-3xl font-bold text-foreground tabular-nums">{xpToday}</span>
					<span class="text-sm text-muted-foreground tabular-nums">/ {dailyGoal} XP</span>
				</div>
				<p class="text-balance text-xs leading-relaxed text-muted-foreground tabular-nums">
					{#if goalMet}
						Target harian terpenuhi! Terus pertahankan konsistensi belajar Anda.
					{:else}
						Butuh <strong class="font-semibold text-foreground">{remainingXp} XP</strong> lagi untuk
						mencapai target hari ini.
					{/if}
				</p>
			</div>
		</div>
	</Card.Content>

	<Card.Footer class="flex-col items-stretch gap-3">
		<Separator />
		<div class="flex items-center justify-between gap-2">
			<span class="text-xs text-muted-foreground">Target dapat disesuaikan kapan saja</span>
			<a
				href={`${resolve('/profile')}?tab=learning`}
				class="inline-flex shrink-0 items-center gap-1.5 text-xs font-semibold text-primary-ink transition-colors hover:underline"
			>
				<Settings2 class="size-3.5" aria-hidden="true" />
				Ubah target
			</a>
		</div>
	</Card.Footer>
</Card.Root>
