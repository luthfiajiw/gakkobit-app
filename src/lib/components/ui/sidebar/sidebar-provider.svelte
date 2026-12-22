<script lang="ts">
	import * as Tooltip from '$lib/components/ui/tooltip/index.js';
	import { cn, type WithElementRef } from '$lib/utils.js';
	import {
		SIDEBAR_OPEN_COOKIE,
		SIDEBAR_STORAGE_KEY,
		SIDEBAR_WIDTH,
		SIDEBAR_WIDTH_ICON
	} from './constants.js';
	import { setSidebar } from './context.svelte.js';
	import { onMount } from 'svelte';
	import type { HTMLAttributes } from 'svelte/elements';

	let {
		ref = $bindable(null),
		open = $bindable(false),
		onOpenChange = () => {},
		class: className,
		style,
		children,
		...restProps
	}: WithElementRef<HTMLAttributes<HTMLDivElement>> & {
		open?: boolean;
		onOpenChange?: (open: boolean) => void;
	} = $props();

	// Mirror the preference in a cookie so SSR can render the same desktop state.
	function writeSidebarCookie(value: boolean) {
		try {
			const secure = window.location.protocol === 'https:' ? '; Secure' : '';
			document.cookie = `${SIDEBAR_OPEN_COOKIE}=${value}; Path=/; Max-Age=31536000; SameSite=Lax${secure}`;
		} catch {
			// The sidebar still works in memory when cookies are unavailable.
		}
	}

	const sidebar = setSidebar({
		open: () => open,
		setOpen: (value: boolean) => {
			open = value;
			onOpenChange(value);
			writeSidebarCookie(value);

			try {
				window.localStorage.setItem(SIDEBAR_STORAGE_KEY, String(value));
			} catch {
				// Keep the toggle usable when storage is unavailable.
			}
		}
	});

	onMount(() => {
		let stored: string | null;
		try {
			stored = window.localStorage.getItem(SIDEBAR_STORAGE_KEY);
		} catch {
			return;
		}

		if (stored !== 'true' && stored !== 'false') return;

		const savedOpen = stored === 'true';
		if (savedOpen !== open) {
			open = savedOpen;
			writeSidebarCookie(savedOpen);
		}
	});
</script>

<svelte:window onkeydown={sidebar.handleShortcutKeydown} />

<Tooltip.Provider delayDuration={0}>
	<div
		data-slot="sidebar-wrapper"
		style="--sidebar-width: {SIDEBAR_WIDTH}; --sidebar-width-icon: {SIDEBAR_WIDTH_ICON}; {style}"
		class={cn(
			'group/sidebar-wrapper flex min-h-svh w-full has-data-[variant=inset]:bg-sidebar',
			className
		)}
		bind:this={ref}
		{...restProps}
	>
		{@render children?.()}
	</div>
</Tooltip.Provider>
