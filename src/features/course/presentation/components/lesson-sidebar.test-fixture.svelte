<script lang="ts">
	import type { ComponentProps } from 'svelte';
	import LessonSidebar from './lesson-sidebar.svelte';

	let { isMobileOpen = $bindable(false), ...props }: ComponentProps<typeof LessonSidebar> =
		$props();
</script>

<div class="flex h-[360px] w-full overflow-hidden">
	<div class="min-w-0 flex-1"></div>
	<LessonSidebar bind:isMobileOpen {...props} />
</div>
