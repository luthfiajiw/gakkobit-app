<script lang="ts">
	import type { LayoutProps } from './$types';
	let { children }: LayoutProps = $props();
</script>

<div data-admin-shell class="mx-auto w-full max-w-341.5 p-4 sm:p-6 lg:p-8">
	{@render children?.()}
</div>
