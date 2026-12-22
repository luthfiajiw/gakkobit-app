<script lang="ts">
	import DashboardView from '$features/dashboard/presentation/views/dashboard-view.svelte';
	import JlptPlacementOnboardingBanner from '$features/jlpt/presentation/components/jlpt-placement-onboarding-banner.svelte';
	import type { PageProps } from './$types';
	import AchievementNotice from '$features/achievement/presentation/components/achievement-notice.svelte';

	let { data }: PageProps = $props();
</script>

<svelte:head>
	<title>Dashboard - Gakkobit</title>
	<meta name="description" content="Dashboard belajar harian Gakkobit." />
</svelte:head>

<JlptPlacementOnboardingBanner status={data.placementStatus} />
<AchievementNotice />

<DashboardView
	pathHint={data.pathHint}
	displayName={data.user?.display_name ?? 'Pengguna'}
	srsSummary={data.srsSummary}
	activityToday={data.activityToday}
	xpSummary={data.xpSummary}
	srsStats={data.srsStats}
	activityHeatmap={data.activityHeatmap}
	learningProgress={data.learningProgress}
	courseResume={data.courseResume}
	errorMessage={data.errorMessage}
/>
