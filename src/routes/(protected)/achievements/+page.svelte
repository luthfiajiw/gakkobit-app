<script lang="ts">
	import AchievementView from '$features/achievement/presentation/views/achievement-view.svelte';
	import type { PageProps } from './$types';

	let { data }: PageProps = $props();
</script>

<AchievementView items={data.items} />
