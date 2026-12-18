<script lang="ts">
	import LeagueView from '$features/league/presentation/views/league-view.svelte';
	import type { PageProps } from './$types';

	let { data }: PageProps = $props();
</script>

<LeagueView initial={data.board} tiers={data.tiers} history={data.history} />
