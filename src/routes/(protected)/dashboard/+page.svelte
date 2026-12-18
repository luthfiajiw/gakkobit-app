<script lang="ts">
	import DashboardView from '$features/dashboard/presentation/views/dashboard-view.svelte';
	import JlptPlacementOnboardingBanner from '$features/jlpt/presentation/components/jlpt-placement-onboarding-banner.svelte';
	import type { PageProps } from './$types';
	import { resolve } from '$app/paths';
	import AchievementNotice from '$features/achievement/presentation/components/achievement-notice.svelte';

	let { data }: PageProps = $props();
</script>

<svelte:head>
	<title>Dashboard - Gakkobit</title>
	<meta name="description" content="Dashboard belajar harian Gakkobit." />
</svelte:head>

<JlptPlacementOnboardingBanner status={data.placementStatus} />
<AchievementNotice />

{#if data.xpSummary}
	<div class="mx-4 mt-4 flex flex-wrap items-center gap-x-5 gap-y-2 rounded-xl border bg-card px-4 py-3 text-sm sm:mx-6">
		<span class="font-semibold">{data.xpSummary.total_xp.toLocaleString('id-ID')} Total XP</span>
		{#if data.xpSummary.league_participating}
			<a class="underline" href={resolve('/league')}>{data.xpSummary.weekly_league_xp.toLocaleString('id-ID')} XP liga</a>
		{/if}
		<a class="underline" href={resolve('/achievements')}>Lihat pencapaian</a>
	</div>
{/if}

<DashboardView
	displayName={data.user?.display_name ?? 'Pengguna'}
	srsSummary={data.srsSummary}
	activityToday={data.activityToday}
	srsStats={data.srsStats}
	activityHeatmap={data.activityHeatmap}
	learningProgress={data.learningProgress}
	errorMessage={data.errorMessage}
/>
