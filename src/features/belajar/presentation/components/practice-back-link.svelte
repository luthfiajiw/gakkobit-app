<script lang="ts">
	import { resolve } from '$app/paths';
	import BackLink from '$lib/components/back-link.svelte';
	import { practiceCourse } from '$lib/navigation/practice-library';

	let { fallback = '/belajar' }: { fallback?: '/belajar' | '/dashboard' } = $props();
	const course = $derived(practiceCourse());
</script>

{#if course}
	<BackLink
		href={`${resolve('/belajar')}?course=${encodeURIComponent(course)}&tab=latihan`}
		label="Kembali ke Latihan Saya"
	/>
{:else}
	<BackLink
		href={resolve(fallback)}
		label={fallback === '/dashboard' ? 'Kembali ke Dashboard' : 'Kembali ke halaman Belajar'}
	/>
{/if}
