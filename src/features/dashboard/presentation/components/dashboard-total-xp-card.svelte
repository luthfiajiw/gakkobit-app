<script lang="ts">
	import LevelProgress from '$features/activity/presentation/components/activity-level-progress.svelte';
	import { resolve } from '$app/paths';
	import type { ActivityXpSummary } from '$features/activity/domain/entities/activity.entity';
	import * as Card from '$lib/components/ui/card/index.js';
	import { ArrowRight, Medal, Trophy } from '@lucide/svelte';

	let { summary }: { summary: ActivityXpSummary } = $props();
</script>

<Card.Root>
	<Card.Content class="flex flex-wrap items-center justify-between gap-4">
		<div class="flex items-center gap-4">
			<span
				class="flex size-14 shrink-0 items-center justify-center rounded-2xl border border-amber-300 bg-amber-100 text-amber-800 dark:border-amber-800 dark:bg-amber-950/50 dark:text-amber-300"
			>
				<Trophy class="size-7" aria-hidden="true" />
			</span>
			<div>
				<Card.Title role="heading" aria-level={2} class="text-sm font-semibold">
					Total XP
				</Card.Title>
				<p class="font-mono text-3xl font-bold text-primary-ink tabular-nums">
					{summary.total_xp.toLocaleString('id-ID')}
				</p>
			</div>
		</div>
		<a
			href={resolve('/achievements')}
			class="inline-flex items-center gap-1.5 py-2 text-xs font-semibold text-primary-ink hover:underline"
		>
			Lihat pencapaian
			<ArrowRight class="size-4" aria-hidden="true" />
		</a>
		{#if summary.account_level}<LevelProgress level={summary.account_level} />{/if}
	</Card.Content>
	{#if summary.league_participating}
		<Card.Footer>
			<a
				href={resolve('/league')}
				class="flex w-full flex-wrap items-center gap-2 border-t pt-4 text-sm hover:underline"
			>
				<Medal class="size-4 text-primary-ink" aria-hidden="true" />
				Liga minggu ini
				<span class="ml-auto font-semibold tabular-nums">
					{summary.weekly_league_xp.toLocaleString('id-ID')} XP
				</span>
				<ArrowRight class="size-4" aria-hidden="true" />
			</a>
		</Card.Footer>
	{/if}
</Card.Root>
