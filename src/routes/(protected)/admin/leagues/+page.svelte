<script lang="ts">
	import LeagueAdminView from '$features/league/presentation/views/league-admin-view.svelte';
	import type { PageProps } from './$types';

	let { data }: PageProps = $props();
</script>
<LeagueAdminView members={data.members} flagged={data.flagged} />
