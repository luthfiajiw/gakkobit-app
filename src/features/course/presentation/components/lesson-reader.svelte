<script lang="ts">
	import { getLessonSpeechTokenUseCase } from '$dependencies/course.dependency';
	import { AzureLessonSpeech } from '$lib/lesson-speech/azure';
	import { createLessonReader } from '$lib/lesson-speech/reader';
	import { sanitizeHtml } from '$lib/utils/sanitize-html';

	let { lessonId, content }: { lessonId: string; content: string } = $props();
	let sanitizedContent = $derived(sanitizeHtml(content));
	let root: HTMLDivElement;
	let overlay: HTMLDivElement;
	let error = $state('');
	let reader: ReturnType<typeof createLessonReader> | undefined;

	$effect(() => {
		const id = lessonId;
		// Rebuild text-node mappings after Svelte replaces the HTML, even for the same lesson.
		void sanitizedContent;
		error = '';
		if (!root || !overlay || !id) return;
		const azure = new AzureLessonSpeech((signal) => getLessonSpeechTokenUseCase.exec(id, signal));
		const controller = createLessonReader(root, overlay, {
			synthesize: azure.synthesize,
			error: (message) => {
				error = message;
			}
		});
		reader = controller;
		return () => {
			controller.destroy();
			reader = undefined;
		};
	});
</script>

<div class="relative isolate -ml-6 box-border pl-8">
	<div bind:this={root} class="course-lesson-html">
		<!-- eslint-disable-next-line svelte/no-at-html-tags -->
		{@html sanitizedContent}
	</div>
	<div bind:this={overlay} class="pointer-events-none absolute inset-0 z-[2]"></div>
</div>
{#if error}
	<div
		class="mt-3 flex flex-wrap items-center gap-3 text-sm text-red-700 dark:text-red-300"
		role="alert"
	>
		<span>{error}</span>
		<button
			type="button"
			class="rounded-sm border border-current px-3 py-1 font-medium"
			onclick={() => reader?.retry()}
		>
			Coba lagi
		</button>
	</div>
{/if}
