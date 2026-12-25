<script lang="ts">
	import ManagementAsyncSelect, { type AsyncSelectOption } from '$lib/components/management-async-select.svelte';
	import { questionKanaTemplatesUseCase } from '$dependencies/question.dependency';
	import * as RadioGroup from '$lib/components/ui/radio-group';
	import { Checkbox } from '$lib/components/ui/checkbox';
	import { Input } from '$lib/components/ui/input';
	import * as Card from '$lib/components/ui/card';
	import type { QuestionAdminFormQuestion } from '$features/question/presentation/models/question-admin-content-form.model';
	import type { QuestionKanaTemplateMetadata } from '$features/question/domain/entities/question-kana-template.entity';
	import { Button } from '$lib/components/ui/button';
	import { Trash as Trash2 } from '@lucide/svelte';
	let {
		questions = $bindable([]),
		skill,
		templates
	}: {
		questions: QuestionAdminFormQuestion[];
		skill: string;
		templates: QuestionKanaTemplateMetadata[];
	} = $props();
	const id = $props.id();
	let pickedTemplates = $state<Record<string, string>>({});
	function templateOption(template: QuestionKanaTemplateMetadata): AsyncSelectOption {
		return {
			value: String(template.id),
			label: `${template.script} ${template.character} · ${template.romaji} (${template.source_version})`
		};
	}
	const templateLabels = $derived(Object.fromEntries(templates.map((template) => {
		const option = templateOption(template);
		return [option.value, option.label];
	})));
	async function searchTemplates(search: string) {
		const { items } = await questionKanaTemplatesUseCase.list({ page: 1, limit: 20, search });
		return items.map(templateOption);
	}
	function addQuestion() {
		questions.push({
			question_type: skill === 'reading' ? 'multiple_choice' : 'stroke_writing',
			prompt_text: '',
			stimulus_text: '',
			stimulus_media_url: null,
			explanation: '',
			points: 1,
			stroke_template_id: null,
			show_writing_guide: true,
			options:
				skill === 'reading'
					? [
							{ label: '', media_url: null, is_correct: true },
							{ label: '', media_url: null, is_correct: false }
						]
					: []
		});
	}
</script>

<div class="space-y-4 pt-6 pb-6">
	<h2 class="text-xl font-semibold">Soal ({questions.length})</h2>
	{#each questions as question, i (question)}
		<Card.Root size="sm" class="gap-4 px-(--card-spacing)">
			<div class="flex items-center justify-between">
				<h2 class="text-lg font-semibold underline">Soal {i + 1}</h2>
				<Button variant="ghost" size="icon" type="button" onclick={() => questions.splice(i, 1)}>
					<Trash2 class="size-4 text-destructive" />
				</Button>
			</div>
			<label class="block text-sm">
				Instruksi
				<Input bind:value={question.prompt_text} class="mt-2 h-10" />
			</label>
			<label class="block text-sm">
				Stimulus teks
				<Input bind:value={question.stimulus_text} class="mt-2 h-10" />
			</label>
			<label class="block text-sm">
				URL media stimulus
				<Input
					value={question.stimulus_media_url ?? ''}
					oninput={(e) => (question.stimulus_media_url = e.currentTarget.value || null)}
					class="mt-2 h-10"
				/>
			</label>
			<div class="grid gap-4 sm:grid-cols-2">
				<label class="block text-sm">
					Poin
					<Input bind:value={question.points} type="number" min="1" class="mt-2 h-10" />
				</label>
				<label class="block text-sm">
					Penjelasan
					<Input bind:value={question.explanation} class="mt-2 h-10" />
				</label>
			</div>
			{#if skill === 'writing'}
				{@const templateId = question.stroke_template_id}
				<ManagementAsyncSelect
					id={`${id}-template-${i}`}
					label="Template kana"
					placeholder="Cari template kana..."
					value={templateId ? { value: templateId, label: pickedTemplates[templateId] ?? templateLabels[templateId] ?? templateId } : null}
					search={searchTemplates}
					onValueChange={(option) => {
						if (option) pickedTemplates[option.value] = option.label;
						question.stroke_template_id = option?.value ?? null;
					}}
				/>
				<label class="flex items-center gap-2 text-sm">
					<Checkbox bind:checked={question.show_writing_guide} />
					Tampilkan panduan goresan
				</label>
			{:else}
				<div class="space-y-2">
					<p class="text-sm font-medium">Pilihan jawaban</p>
					<RadioGroup.Root
						value={String(question.options.findIndex((option) => option.is_correct))}
						onValueChange={(value) =>
							question.options.forEach(
								(entry, index) => (entry.is_correct = String(index) === value)
							)}
						aria-label={`Jawaban benar soal ${i + 1}`}
					>
						{#each question.options as option, j (option)}
							<div
								class="flex items-center gap-2 rounded-lg border bg-background p-2 sm:grid-cols-[auto_1fr_auto]"
							>
								<RadioGroup.Item value={String(j)} aria-label={`Jawaban benar pilihan ${j + 1}`} />
								<div class="w-full space-y-2">
									<Input bind:value={option.label} class="h-10" placeholder={`Pilihan ${j + 1}`} />
									<Input
										type="url"
										value={option.media_url ?? ''}
										oninput={(e) => (option.media_url = e.currentTarget.value || null)}
										class="h-10"
										placeholder="URL media pilihan (opsional)"
									/>
								</div>
								<Button
									variant="ghost"
									size="icon"
									type="button"
									onclick={() => question.options.splice(j, 1)}
								>
									<Trash2 class="size-4 text-destructive" />
								</Button>
							</div>
						{/each}
					</RadioGroup.Root>
					<button
						type="button"
						class="text-sm text-primary-ink"
						onclick={() => question.options.push({ label: '', media_url: null, is_correct: false })}
					>
						Tambah pilihan
					</button>
				</div>
			{/if}
		</Card.Root>
	{/each}
	<Button variant="outline" class="w-full" onclick={addQuestion}>Tambah Soal</Button>
</div>
