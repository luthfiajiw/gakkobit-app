<script lang="ts">
	import JlptWeaknessAnalysisView from '$features/jlpt/presentation/views/jlpt-weakness-analysis-view.svelte';
	import type { PageProps } from './$types';

	let { data }: PageProps = $props();
</script>

<svelte:head>
	<title>Analisis Kelemahan JLPT - Gakkobit</title>
</svelte:head>

<JlptWeaknessAnalysisView
	analysis={data.analysis}
	selectedLevel={data.selectedLevel}
	loadError={data.loadError}
/>
