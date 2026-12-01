<script lang="ts">
	import type {
		ActivityHeatmap,
		ActivityTodaySummary
	} from '$features/activity/domain/entities/activity.entity';
	import type { SrsStats, SrsSummary } from '$features/srs/domain/entities/srs.entity';
	import { tryGetSrsSummaryContext } from '$features/srs/presentation/contexts/srs-summary-context';
	import DashboardAccuracyCard from '../components/dashboard-accuracy-card.svelte';
	import DashboardActivityHeatmap from '../components/dashboard-activity-heatmap.svelte';
	import DashboardJlptMasteryCard from '../components/dashboard-jlpt-mastery-card.svelte';
	import DashboardReviewCtaCard from '../components/dashboard-review-cta-card.svelte';
	import DashboardStreakCard from '../components/dashboard-streak-card.svelte';
	import DashboardXpGoalCard from '../components/dashboard-xp-goal-card.svelte';
	import { AlertCircle } from 'lucide-svelte';

	interface Props {
		displayName: string;
		srsSummary: SrsSummary | null;
		activityToday: ActivityTodaySummary | null;
		srsStats?: SrsStats | null;
		activityHeatmap?: ActivityHeatmap | null;
		errorMessage?: string | null;
	}

	let {
		displayName,
		srsSummary,
		activityToday,
		srsStats = null,
		activityHeatmap = null,
		errorMessage = null
	}: Props = $props();

	const srsSummaryContext = tryGetSrsSummaryContext();
	const firstName = $derived(displayName.trim().split(/\s+/)[0] || 'Pengguna');

	$effect(() => {
		if (srsSummary) {
			srsSummaryContext?.setSummary(srsSummary);
		}
	});
</script>

<div class="space-y-8 p-4 pb-6 sm:p-6 sm:pb-8">
	<section class="flex flex-col gap-1">
		<h1 class="text-2xl font-bold tracking-tight text-foreground sm:text-3xl">
			Selamat datang kembali, {firstName}
		</h1>
		<p class="text-sm text-muted-foreground">
			Pantau jadwal review kotoba, jaga streak harian, dan capai target XP Anda hari ini.
		</p>
	</section>

	{#if errorMessage}
		<div
			class="flex items-center gap-3 rounded-xl border border-amber-300 bg-amber-50 p-4 text-sm text-amber-900 dark:border-amber-800 dark:bg-amber-950/40 dark:text-amber-200"
			role="status"
		>
			<AlertCircle class="size-5 shrink-0" />
			<p>{errorMessage}</p>
		</div>
	{/if}

	<div class="grid grid-cols-1 gap-6 lg:grid-cols-12">
		<div class="lg:col-span-12">
			<DashboardReviewCtaCard summary={srsSummary} />
		</div>
		<div class="lg:col-span-6">
			<DashboardStreakCard activity={activityToday} />
		</div>
		<div class="lg:col-span-6">
			<DashboardXpGoalCard activity={activityToday} />
		</div>
		<div class="lg:col-span-7">
			<DashboardJlptMasteryCard stats={srsStats} />
		</div>
		<div class="lg:col-span-5">
			<DashboardAccuracyCard accuracy={srsStats?.accuracy_30d ?? null} />
		</div>
		<div class="lg:col-span-12">
			<DashboardActivityHeatmap heatmap={activityHeatmap} />
		</div>
	</div>
</div>
