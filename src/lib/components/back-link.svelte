<script lang="ts">
	import { ArrowLeft } from '@lucide/svelte';
	import { Button } from '$lib/components/ui/button';

	let { href, label }: { href: string; label: string } = $props();
</script>

<Button {href} variant="outline" size="icon" aria-label={label} title={label} class="self-start">
	<ArrowLeft aria-hidden="true" />
</Button>
