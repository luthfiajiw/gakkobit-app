<script lang="ts">
	import { Badge } from '$lib/components/ui/badge/index.js';
	import * as Card from '$lib/components/ui/card/index.js';
	import type { ActivityTodaySummary } from '$features/activity/domain/entities/activity.entity';
	import { cn } from '$lib/utils.js';
	import { AlertTriangle, CheckCircle2, Flame, Snowflake, Trophy } from 'lucide-svelte';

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

<Card.Root class="flex h-full flex-col justify-between shadow-xs">
	<Card.Header class="pb-3">
		<div class="flex items-center justify-between gap-2">
			<Card.Title class="text-base font-bold">Streak Belajar</Card.Title>
			{#if activeToday}
				<Badge
					variant="outline"
					class="gap-1 border-emerald-300 bg-emerald-50 text-[11px] font-semibold text-emerald-700 dark:border-emerald-800 dark:bg-emerald-950/40 dark:text-emerald-300"
				>
					<CheckCircle2 class="size-3" />
					Sudah aktif hari ini
				</Badge>
			{:else if streakAtRisk}
				<Badge
					variant="outline"
					class="gap-1 border-amber-300 bg-amber-50 text-[11px] font-semibold text-amber-800 dark:border-amber-800 dark:bg-amber-950/40 dark:text-amber-300"
				>
					<AlertTriangle class="size-3" />
					Streak terancam
				</Badge>
			{:else}
				<Badge variant="secondary" class="text-[11px] font-medium">Belum belajar hari ini</Badge>
			{/if}
		</div>
	</Card.Header>

	<Card.Content class="flex flex-1 flex-col justify-between gap-5">
		<div class="flex items-center gap-4">
			<div
				class={cn(
					'flex size-14 shrink-0 items-center justify-center rounded-2xl border',
					currentStreak > 0
						? 'border-orange-200 bg-orange-50 text-orange-500 dark:border-orange-900 dark:bg-orange-950/40 dark:text-orange-400'
						: 'border-border bg-muted text-muted-foreground'
				)}
			>
				<Flame class="size-7" />
			</div>
			<div>
				<div class="flex items-baseline gap-1.5">
					<span class="text-3xl font-extrabold tracking-tight text-foreground">{currentStreak}</span>
					<span class="text-sm font-medium text-muted-foreground">hari berturut-turut</span>
				</div>
				<p class="mt-0.5 inline-flex items-center gap-1 text-xs text-muted-foreground">
					<Trophy class="size-3.5 text-amber-500" />
					Rekor terpanjang: <strong class="font-semibold text-foreground">{longestStreak} hari</strong>
				</p>
			</div>
		</div>

		<div class="rounded-xl border bg-sky-50/70 p-3.5 dark:bg-sky-950/20">
			<div class="flex items-center justify-between gap-2">
				<div class="flex items-center gap-2">
					<Snowflake class="size-4 text-sky-600 dark:text-sky-400" />
					<span class="text-xs font-semibold text-foreground">Streak Freeze</span>
				</div>
				<div class="flex items-center gap-1.5">
					{#each freezeSlots as filled, index (index)}
						<span
							class={cn(
								'flex size-6 items-center justify-center rounded-full border text-xs transition',
								filled
									? 'border-sky-300 bg-sky-500 text-white dark:border-sky-700'
									: 'border-dashed border-sky-300/80 bg-background text-muted-foreground/40 dark:border-sky-800'
							)}
							aria-hidden="true"
						>
							<Snowflake class="size-3.5" />
						</span>
					{/each}
					<span class="ml-1 text-xs font-bold text-sky-700 dark:text-sky-300">
						{freezesAvailable}/{maxFreezes}
					</span>
				</div>
			</div>
			<p class="mt-2 text-xs text-muted-foreground">
				{#if freezesAvailable >= maxFreezes}
					Slot freeze penuh. Freeze otomatis melindungi streak saat Anda berhalangan 1 hari.
				{:else}
					<strong class="font-semibold text-foreground">{nextFreezeInDays} hari lagi</strong> menuju
					freeze berikutnya (1 freeze tiap kelipatan 7 hari).
				{/if}
			</p>
		</div>
	</Card.Content>
</Card.Root>
