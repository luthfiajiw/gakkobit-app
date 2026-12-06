<script lang="ts">
	import DashboardView from '$features/dashboard/presentation/views/dashboard-view.svelte';
	import type { PageProps } from './$types';

	let { data }: PageProps = $props();
</script>

<svelte:head>
	<title>Dashboard - Gakkobit</title>
	<meta name="description" content="Dashboard belajar harian Gakkobit." />
</svelte:head>

<DashboardView
	displayName={data.user?.display_name ?? 'Pengguna'}
	srsSummary={data.srsSummary}
	activityToday={data.activityToday}
	srsStats={data.srsStats}
	activityHeatmap={data.activityHeatmap}
	learningProgress={data.learningProgress}
	errorMessage={data.errorMessage}
/>
