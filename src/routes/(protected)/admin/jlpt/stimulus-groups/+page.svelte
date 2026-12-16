<script lang="ts">
	import JlptAdminStimulusGroupsView from '$features/jlpt/presentation/views/jlpt-admin-stimulus-groups-view.svelte';
	import type { PageProps } from './$types';

	let { data }: PageProps = $props();
</script>

<svelte:head>
	<title>Grup Stimulus JLPT - Admin Gakkobit</title>
</svelte:head>

<JlptAdminStimulusGroupsView
	items={data.items}
	meta={data.meta}
	voices={data.voices}
	filters={data.filters}
/>
