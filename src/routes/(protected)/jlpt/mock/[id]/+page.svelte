<script lang="ts">
	import JlptPackageDetailView from '$features/jlpt/presentation/views/jlpt-package-detail-view.svelte';
	import type { PageProps } from './$types';

	let { data }: PageProps = $props();
</script>

<svelte:head>
	<title>{data.pkg.title} - Simulasi JLPT Gakkobit</title>
</svelte:head>

<JlptPackageDetailView pkg={data.pkg} />
