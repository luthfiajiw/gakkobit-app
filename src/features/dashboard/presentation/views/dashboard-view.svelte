<script lang="ts">
	import type {
		ActivityHeatmap,
		ActivityTodaySummary,
		ActivityXpSummary,
		LearningProgress
	} from '$features/activity/domain/entities/activity.entity';
	import type { SrsStats, SrsSummary } from '$features/srs/domain/entities/srs.entity';
	import { tryGetSrsSummaryContext } from '$features/srs/presentation/contexts/srs-summary-context';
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
	import { AlertCircle, Library } from 'lucide-svelte';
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

<div class="mx-auto flex flex-col gap-6 px-4 py-6 sm:px-6 sm:py-8 lg:px-8">
	<section class="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
		<div class="flex flex-col gap-1">
			<h1
				class="text-2xl leading-snug font-bold tracking-tight text-balance text-foreground sm:text-3xl lg:text-4xl"
			>
				Dashboard
			</h1>
			<p class="text-sm text-pretty text-muted-foreground sm:text-base">
				Halo {firstName}, lanjutkan kursus, pantau progres modul, jaga streak harian, dan capai
				target XP Anda hari ini.
			</p>
		</div>

		{#if srsSummary}
			<Badge
				variant="outline"
				class="h-auto gap-2 self-start rounded-full border-border bg-card px-4 py-2 text-xs font-semibold text-muted-foreground tabular-nums sm:self-auto"
			>
				<Library class="size-4 text-primary-ink" aria-hidden="true" />
				<span>
					{srsSummary.enrolled_topics_count} topik terdaftar · {srsSummary.total_cards} kartu
				</span>
			</Badge>
		{/if}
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
