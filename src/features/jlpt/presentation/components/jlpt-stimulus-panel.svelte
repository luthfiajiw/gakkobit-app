<script lang="ts">
	import DOMPurify from 'isomorphic-dompurify';
	import type { JlptStudentStimulusGroup } from '../../domain/entities/jlpt.entity';
	import { BookOpenText } from '@lucide/svelte';

	interface Props {
		stimulus: JlptStudentStimulusGroup;
		allowAudioReplay?: boolean;
	}

	let { stimulus, allowAudioReplay = false }: Props = $props();

	const safeHtml = $derived(stimulus.content_html ? DOMPurify.sanitize(stimulus.content_html) : '');
</script>

<div class="space-y-3 rounded-xl border border-border bg-card p-4 sm:p-5" data-jlpt-stimulus>
	{#if stimulus.title}
		<div class="flex items-center gap-2 border-b border-border/60 pb-2.5">
			<BookOpenText class="size-4 text-primary-ink" aria-hidden="true" />
			<h3 class="text-sm font-semibold text-foreground">{stimulus.title}</h3>
		</div>
	{/if}

	{#if stimulus.image_url}
		<div class="overflow-hidden rounded-lg border border-border bg-muted/20">
			<img
				src={stimulus.image_url}
				alt={stimulus.title || 'Gambar stimulus JLPT'}
				class="max-h-96 w-full object-contain"
			/>
		</div>
	{/if}

	{#if safeHtml}
		<div class="prose prose-sm dark:prose-invert max-w-none leading-relaxed text-foreground">
			<!-- eslint-disable-next-line svelte/no-at-html-tags -->
			{@html safeHtml}
		</div>
	{/if}

	{#if allowAudioReplay && stimulus.audio_url}
		<div class="pt-2">
			<audio controls src={stimulus.audio_url} class="h-9 w-full"></audio>
		</div>
	{/if}
</div>
