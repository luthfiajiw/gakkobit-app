<script lang="ts">
	import type {
		ActivityHeatmap,
		ActivityTodaySummary,
		ActivityXpSummary,
		LearningProgress
	} from '$features/activity/domain/entities/activity.entity';
	import AchievementNotice from '$features/achievement/presentation/components/achievement-notice.svelte';
	import type { SrsStats, SrsSummary } from '$features/srs/domain/entities/srs.entity';
	import { tryGetSrsSummaryContext } from '$features/srs/presentation/contexts/srs-summary-context.svelte';
	import taiko from '$lib/assets/images/taiko.webp';
	import { Badge } from '$lib/components/ui/badge/index.js';
	import DashboardAccuracyCard from '../components/dashboard-accuracy-card.svelte';
	import DashboardActivityHeatmap from '../components/dashboard-activity-heatmap.svelte';
	import DashboardContinueLearningCard from '../components/dashboard-continue-learning-card.svelte';
	import DashboardJlptMasteryCard from '../components/dashboard-jlpt-mastery-card.svelte';
	import DashboardModuleProgressCard from '../components/dashboard-module-progress-card.svelte';
	import DashboardStreakCard from '../components/dashboard-streak-card.svelte';
	import DashboardTotalXpCard from '../components/dashboard-total-xp-card.svelte';
	import DashboardXpGoalCard from '../components/dashboard-xp-goal-card.svelte';
	import type { DashboardCourseResume } from '../server/dashboard-course-resume';
	import { CircleExclamationPoint as AlertCircle, Library } from '@lucide/svelte';
	import { resolve } from '$app/paths';
	import type { Pathname } from '$app/types';
	import type { PathNode } from '$features/belajar/domain/entities/belajar-path.entity';
	import * as Card from '$lib/components/ui/card';
	import { Button } from '$lib/components/ui/button';

	interface Props {
		pathHint?: { id: string; title?: string; node?: PathNode } | null;
		displayName: string;
		srsSummary: SrsSummary | null;
		activityToday: ActivityTodaySummary | null;
		xpSummary?: ActivityXpSummary | null;
		srsStats?: SrsStats | null;
		activityHeatmap?: ActivityHeatmap | null;
		learningProgress?: LearningProgress | null;
		courseResume: DashboardCourseResume;
		errorMessage?: string | null;
	}

	let {
		pathHint,
		displayName,
		srsSummary,
		activityToday,
		xpSummary = null,
		srsStats = null,
		activityHeatmap = null,
		learningProgress = null,
		courseResume,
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

<div class="mx-auto flex flex-col gap-6 p-4 pb-6 sm:p-6 sm:pb-8">
	<section class="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
		<div class="flex w-full flex-col">
			<div class="flex items-center gap-3">
				<h1
					class="text-2xl leading-snug font-bold tracking-tight text-balance text-foreground sm:text-3xl lg:text-4xl"
				>
					{firstName}-san,
					<span class="whitespace-nowrap">Ganbatte</span>
				</h1>
				<img src={taiko} alt="" class="size-9" />
			</div>
			<p class="text-sm text-pretty text-muted-foreground sm:text-base">
				Lanjutkan kursus, pantau progres modul, jaga streak harian, dan capai target XP kamu hari
				ini.
			</p>
		</div>
	</section>

	{#if errorMessage}
		<div
			class="flex items-center gap-3 rounded-xl border border-amber-300 bg-amber-50 p-4 text-sm text-amber-900 dark:border-amber-800 dark:bg-amber-950/40 dark:text-amber-200"
			role="status"
		>
			<AlertCircle class="size-5 shrink-0" aria-hidden="true" />
			<p>{errorMessage}</p>
		</div>
	{/if}

	<div class="grid grid-cols-1 items-start gap-6 lg:grid-cols-12">
		<div class="contents flex-col gap-6 lg:col-span-8 lg:flex">
			<DashboardContinueLearningCard resume={courseResume} />
			{#if pathHint}
				<Card.Root>
					<Card.Header>
						<Card.Title>Latihan yang Disarankan</Card.Title>
						<Card.Description>{pathHint.title}</Card.Description>
					</Card.Header>
					<Card.Content class="space-y-3">
						{#if pathHint.node}
							<p class="font-semibold">{pathHint.node.title}</p>
							<p class="text-sm">
								{pathHint.node.completed_items}/{pathHint.node.total_items} item · Latihan opsional
							</p>
							<Button
								href={resolve(
									`/belajar?course=${pathHint.id}&latihan=${pathHint.node.id}` as Pathname
								)}
							>
								{pathHint.node.status === 'in_progress' ? 'Lanjutkan Latihan' : 'Mulai Latihan'}
							</Button>
						{:else}
							<p class="text-sm">
								Belum ada latihan untuk dilanjutkan. Lihat jalur atau lanjutkan kursus.
							</p>
						{/if}
						<Button variant="outline" href={resolve(`/belajar?course=${pathHint.id}` as Pathname)}>
							Lihat Jalur Belajar
						</Button>
					</Card.Content>
				</Card.Root>
			{/if}
			<div class="order-1 flex flex-col gap-6">
				<DashboardModuleProgressCard progress={learningProgress} />
				<DashboardJlptMasteryCard stats={srsStats} />
				<DashboardActivityHeatmap heatmap={activityHeatmap} />
			</div>
		</div>

		<aside class="contents flex-col gap-6 lg:col-span-4 lg:flex">
			<AchievementNotice />
			{#if xpSummary}
				<DashboardTotalXpCard summary={xpSummary} />
			{/if}
			<div class="order-2 flex flex-col gap-6">
				<DashboardStreakCard activity={activityToday} />
				<DashboardXpGoalCard activity={activityToday} />
				<DashboardAccuracyCard accuracy={srsStats?.accuracy_30d ?? null} />
			</div>
		</aside>
	</div>
</div>
