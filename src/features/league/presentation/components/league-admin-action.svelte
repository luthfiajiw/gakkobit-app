<script lang="ts">
	import { Button } from '$lib/components/ui/button';
	let { disabled = false, select }: { disabled?: boolean; select: () => void } = $props();
</script>

<Button size="sm" variant="outline" disabled={disabled} onclick={select}>Moderasi</Button>
