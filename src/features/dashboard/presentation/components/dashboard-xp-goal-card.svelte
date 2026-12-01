<script lang="ts">
	import { resolve } from '$app/paths';
	import { Badge } from '$lib/components/ui/badge/index.js';
	import * as Card from '$lib/components/ui/card/index.js';
	import type { ActivityTodaySummary } from '$features/activity/domain/entities/activity.entity';
	import { CheckCircle2, Settings2, Zap } from 'lucide-svelte';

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

	const radius = 42;
	const circumference = 2 * Math.PI * radius;
	const strokeDashoffset = $derived(circumference - (percent / 100) * circumference);
</script>

<Card.Root class="flex h-full flex-col justify-between shadow-xs">
	<Card.Header class="pb-3">
		<div class="flex items-center justify-between gap-2">
			<Card.Title class="text-base font-bold">Target XP Harian</Card.Title>
			{#if goalMet}
				<Badge
					variant="outline"
					class="gap-1 border-emerald-300 bg-emerald-50 text-[11px] font-semibold text-emerald-700 dark:border-emerald-800 dark:bg-emerald-950/40 dark:text-emerald-300"
				>
					<CheckCircle2 class="size-3" />
					Target tercapai!
				</Badge>
			{:else}
				<Badge variant="secondary" class="gap-1 text-[11px] font-semibold">
					<Zap class="size-3 text-amber-500" />
					{percent}%
				</Badge>
			{/if}
		</div>
	</Card.Header>

	<Card.Content class="flex flex-1 flex-col justify-between gap-4">
		<div class="flex items-center gap-5">
			<div class="relative flex size-24 shrink-0 items-center justify-center">
				<svg
					class="-rotate-90 size-24"
					viewBox="0 0 100 100"
					role="img"
					aria-label={`Progres XP harian ${xpToday} dari ${dailyGoal} XP (${percent}%)`}
				>
					<circle
						cx="50"
						cy="50"
						r={radius}
						fill="none"
						stroke="currentColor"
						stroke-width="8"
						class="text-muted/60"
					/>
					<circle
						cx="50"
						cy="50"
						r={radius}
						fill="none"
						stroke="currentColor"
						stroke-width="8"
						stroke-linecap="round"
						stroke-dasharray={circumference}
						stroke-dashoffset={strokeDashoffset}
						class={goalMet
							? 'text-emerald-500 transition-[stroke-dashoffset] duration-500'
							: 'text-primary transition-[stroke-dashoffset] duration-500'}
					/>
				</svg>
				<div class="absolute inset-0 flex flex-col items-center justify-center text-center">
					<span class="text-lg leading-none font-extrabold text-foreground">{percent}%</span>
					<span class="mt-0.5 text-[10px] font-medium text-muted-foreground">XP</span>
				</div>
			</div>

			<div class="min-w-0 space-y-1">
				<p class="text-2xl font-extrabold tracking-tight text-foreground">
					{xpToday}
					<span class="text-sm font-medium text-muted-foreground">/ {dailyGoal} XP</span>
				</p>
				<p class="text-xs leading-relaxed text-muted-foreground">
					{#if goalMet}
						Target harian terpenuhi! Terus pertahankan konsistensi belajar Anda.
					{:else}
						Butuh <strong class="font-semibold text-foreground">{remainingXp} XP</strong> lagi untuk
						mencapai target hari ini.
					{/if}
				</p>
			</div>
		</div>

		<div class="flex items-center justify-between border-t pt-3">
			<span class="text-xs text-muted-foreground">
				Target dapat disesuaikan kapan saja
			</span>
			<a
				href={`${resolve('/profile')}?tab=learning`}
				class="inline-flex items-center gap-1.5 text-xs font-semibold text-primary hover:underline"
			>
				<Settings2 class="size-3.5" />
				Ubah target
			</a>
		</div>
	</Card.Content>
</Card.Root>
