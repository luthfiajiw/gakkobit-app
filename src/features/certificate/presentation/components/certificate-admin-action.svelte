<script lang="ts">
	import { Button } from '$lib/components/ui/button';
	let { label, select }: { label: string; select: () => void } = $props();
</script>

<Button size="sm" variant="outline" onclick={select}>{label}</Button>
