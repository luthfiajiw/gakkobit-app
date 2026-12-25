<script lang="ts">
	import { Badge } from '$lib/components/ui/badge/index.js';
	import * as Card from '$lib/components/ui/card/index.js';
	import type { ActivityTodaySummary } from '$features/activity/domain/entities/activity.entity';
	import { cn } from '$lib/utils.js';
	import streakOffImg from '$lib/assets/images/streak-off.png';
	import streakOnImg from '$lib/assets/images/streak-on.png';
	import { TriangleExclamationPoint as AlertTriangle, CircleCheck as CheckCircle2, Snowflake, Trophy } from '@lucide/svelte';

	interface Props {
		activity: ActivityTodaySummary | null;
	}

	let { activity }: Props = $props();

	const currentStreak = $derived(activity?.current_streak ?? 0);
	const longestStreak = $derived(activity?.longest_streak ?? 0);
	const freezesAvailable = $derived(activity?.freezes_available ?? 0);
	const maxFreezes = $derived(activity?.max_freezes ?? 2);
	const activeToday = $derived(activity?.active_today ?? false);
	const streakAtRisk = $derived(activity?.streak_at_risk ?? false);
	const nextFreezeInDays = $derived(activity?.next_freeze_in_days ?? 7);
	const freezeSlots = $derived(Array.from({ length: maxFreezes }, (_, i) => i < freezesAvailable));
</script>

<Card.Root>
	<Card.Header>
		<div class="flex items-center justify-between gap-2">
			<Card.Title class="text-base font-bold sm:text-lg">Streak Belajar</Card.Title>
			{#if activeToday}
				<Badge
					variant="outline"
					class="h-auto gap-1 border-emerald-300 bg-emerald-100/80 px-2.5 py-1 text-[11px] font-semibold text-emerald-900 dark:border-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-200"
				>
					<CheckCircle2 class="size-3 text-emerald-700 dark:text-emerald-400" aria-hidden="true" />
					Aktif hari ini
				</Badge>
			{:else if streakAtRisk}
				<Badge
					variant="outline"
					class="h-auto gap-1 border-amber-300 bg-amber-100/80 px-2.5 py-1 text-[11px] font-semibold text-amber-900 dark:border-amber-800 dark:bg-amber-950/50 dark:text-amber-200"
				>
					<AlertTriangle class="size-3" aria-hidden="true" />
					Streak terancam
				</Badge>
			{:else}
				<Badge variant="secondary" class="h-auto px-2.5 py-1 text-[11px] font-medium">
					Belum aktif
				</Badge>
			{/if}
		</div>
	</Card.Header>

	<Card.Content class="flex flex-col gap-5">
		<div class="flex items-center gap-4">
			<div
				class={cn(
					'flex size-16 shrink-0 items-center justify-center rounded-2xl border',
					currentStreak > 0
						? 'border-amber-200/80 bg-amber-50 dark:border-amber-900/60 dark:bg-amber-950/40'
						: 'border-border bg-muted'
				)}
			>
				<img
					src={currentStreak > 0 ? streakOnImg : streakOffImg}
					alt=""
					class="size-11 object-contain"
					aria-hidden="true"
				/>
			</div>
			<div class="flex flex-col gap-0.5">
				<div class="flex items-baseline gap-1.5">
					<span class="font-mono text-3xl font-bold text-primary-ink tabular-nums">
						{currentStreak}
					</span>
					<span class="text-sm font-semibold text-foreground">hari berturut-turut</span>
				</div>
				<div class="flex items-center gap-1.5 text-xs text-muted-foreground tabular-nums">
					<Trophy class="size-3.5 shrink-0 text-amber-500" aria-hidden="true" />
					<span>
						Rekor terpanjang: <strong class="font-semibold text-foreground">
							{longestStreak} hari
						</strong>
					</span>
				</div>
			</div>
		</div>

		<div
			class="flex flex-col gap-2 rounded-2xl border border-sky-200/70 bg-sky-50/80 p-4 dark:border-sky-900/50 dark:bg-sky-950/25"
		>
			<div class="flex items-center justify-between gap-2">
				<div class="flex items-center gap-1.5 text-sky-900 dark:text-sky-200">
					<Snowflake class="size-4 shrink-0 text-sky-600 dark:text-sky-400" aria-hidden="true" />
					<span class="text-xs font-semibold">Streak Freeze</span>
				</div>
				<div class="flex items-center gap-1.5">
					{#each freezeSlots as filled, index (index)}
						<span
							class={cn(
								'inline-flex size-6 items-center justify-center rounded-full border transition-colors',
								filled
									? 'border-sky-500 bg-sky-500 text-white dark:border-sky-400 dark:bg-sky-500'
									: 'border-sky-200 bg-card text-sky-600/70 dark:border-sky-800 dark:text-sky-400/60'
							)}
							aria-hidden="true"
						>
							<Snowflake class="size-3.5" />
						</span>
					{/each}
					<span
						class="ml-0.5 font-mono text-sm font-bold text-sky-900 tabular-nums dark:text-sky-200"
					>
						{freezesAvailable}/{maxFreezes}
					</span>
				</div>
			</div>
			<p class="text-xs leading-relaxed text-sky-900/80 tabular-nums dark:text-sky-200/80">
				{#if freezesAvailable >= maxFreezes}
					Slot freeze penuh. Freeze otomatis melindungi streak saat Anda berhalangan 1 hari.
				{:else}
					<strong class="font-semibold text-sky-950 dark:text-sky-100">
						{nextFreezeInDays} hari lagi
					</strong>
					menuju freeze berikutnya (1 freeze tiap kelipatan 7 hari).
				{/if}
			</p>
		</div>
	</Card.Content>
</Card.Root>
