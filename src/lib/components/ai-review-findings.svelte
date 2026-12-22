<script lang="ts">
	import type { AIReview } from '$lib/http/ai-workspace';

	let { review }: { review: AIReview } = $props();
	const severity = { critical: 'Penting', warning: 'Perlu diperiksa', note: 'Catatan' };
</script>

<section class="grid gap-3 rounded-lg border p-4" aria-label="Hasil tinjauan AI">
	<p>{review.summary}</p>
	{#each review.findings as finding, index (index)}
		<article class="grid gap-1 border-t pt-2 text-sm">
			<p class="font-medium">{severity[finding.severity]}: {finding.issue}</p>
			<blockquote class="border-l-2 pl-2">{finding.quote}</blockquote>
			<p>{finding.suggestion}</p>
		</article>
	{:else}
		<p class="text-sm text-muted-foreground">
			Tidak ada temuan yang dilaporkan AI. Tinjauan admin tetap diperlukan.
		</p>
	{/each}
</section>
