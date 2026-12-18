<script lang="ts">
	import { Button } from '$lib/components/ui/button';
	let { edit }: { edit: () => void } = $props();
</script>
<Button size="sm" variant="outline" onclick={edit}>Ubah target</Button>
