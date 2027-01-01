<script lang="ts">
	import { Check } from '@lucide/svelte';
	import type { Snippet } from 'svelte';
	import type { QuestionAdminFormQuestion } from '../models/question-admin-content-form.model';

	let {
		question,
		number,
		templateLabel,
		actions
	}: {
		question: QuestionAdminFormQuestion;
		number: number;
		templateLabel?: string;
		actions?: Snippet;
	} = $props();
	function isWebMedia(url: string | null): url is string {
		return !!url && /^https?:\/\//i.test(url);
	}
</script>

<article
	aria-label={`Soal ${number}`}
	class="min-w-0 space-y-4 rounded-xl border bg-card p-4 sm:p-5"
>
	<header class="flex flex-wrap items-center justify-between gap-2">
		<div class="flex items-center gap-2 text-xs">
			<span class="font-semibold text-foreground">Soal {number}</span>
			<span class="rounded-full bg-muted px-2 py-0.5 text-muted-foreground">
				{question.points ?? '—'} poin
			</span>
		</div>
		{#if actions}
			<div class="flex items-center gap-1">{@render actions()}</div>
		{/if}
	</header>

	<div class="space-y-2">
		{#if question.prompt_text}
			<p class="font-medium wrap-break-word whitespace-pre-wrap">{question.prompt_text}</p>
		{:else}
			<p class="text-sm text-muted-foreground">Instruksi belum diisi.</p>
		{/if}
		{#if question.stimulus_text}
			<p class="rounded-md bg-muted px-3 py-2 wrap-break-word whitespace-pre-wrap">
				{question.stimulus_text}
			</p>
		{/if}
		{#if isWebMedia(question.stimulus_media_url)}
			<img
				src={question.stimulus_media_url}
				alt="Stimulus soal"
				loading="lazy"
				referrerpolicy="no-referrer"
				class="max-h-40 max-w-full rounded-md border object-contain"
			/>
		{/if}
	</div>

	{#if question.question_type === 'stroke_writing'}
		<dl class="grid gap-2 rounded-md border bg-muted/40 px-3 py-2 text-sm sm:grid-cols-2">
			<div class="min-w-0">
				<dt class="text-xs text-muted-foreground">Template kana</dt>
				<dd class="wrap-break-word">
					{templateLabel ?? question.stroke_template_id ?? 'Belum dipilih'}
				</dd>
			</div>
			<div>
				<dt class="text-xs text-muted-foreground">Panduan goresan</dt>
				<dd>{question.show_writing_guide ? 'Ditampilkan' : 'Tidak ditampilkan'}</dd>
			</div>
		</dl>
	{:else}
		<div class="space-y-2">
			<p class="text-xs font-medium text-muted-foreground">Pilihan jawaban</p>
			{#if question.options?.length}
				<ol class="grid gap-2 text-sm sm:grid-cols-2">
					{#each question.options as option, index (option)}
						<li
							class={[
								'flex min-w-0 items-start gap-2 rounded-md border px-3 py-2',
								option.is_correct ? 'border-primary/30 bg-primary/5' : 'bg-muted/40'
							]}
						>
							<span
								aria-hidden="true"
								class="grid size-6 shrink-0 place-items-center rounded bg-background text-xs font-semibold"
							>
								{index < 26 ? String.fromCharCode(65 + index) : index + 1}
							</span>
							<div class="min-w-0 flex-1 space-y-1">
								<div class="flex min-h-6 flex-wrap items-center gap-x-3 gap-y-1">
									<span class="min-w-0 flex-1 wrap-break-word">{option.label || '—'}</span>
									{#if option.is_correct}
										<span
											class="inline-flex items-center gap-1 text-xs font-semibold text-primary-ink"
										>
											<Check class="size-3.5" aria-hidden="true" /> Jawaban benar
										</span>
									{/if}
								</div>
								{#if isWebMedia(option.media_url)}
									<img
										src={option.media_url}
										alt={`Media pilihan ${index + 1}`}
										loading="lazy"
										referrerpolicy="no-referrer"
										class="max-h-24 max-w-full rounded object-contain"
									/>
								{/if}
							</div>
						</li>
					{/each}
				</ol>
			{:else}
				<p class="text-sm text-muted-foreground">Belum ada pilihan.</p>
			{/if}
		</div>
	{/if}

	{#if question.explanation}
		<div class="space-y-1 border-t pt-3 text-sm">
			<p class="text-xs font-medium text-muted-foreground">Penjelasan</p>
			<p class="wrap-break-word whitespace-pre-wrap">{question.explanation}</p>
		</div>
	{/if}
</article>
