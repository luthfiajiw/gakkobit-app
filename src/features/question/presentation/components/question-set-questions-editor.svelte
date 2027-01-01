<script lang="ts">
	import { Pencil, Plus, Trash } from '@lucide/svelte';
	import { questionKanaTemplatesUseCase } from '$dependencies/question.dependency';
	import ManagementAsyncSelect, {
		type AsyncSelectOption
	} from '$lib/components/management-async-select.svelte';
	import { Button } from '$lib/components/ui/button';
	import { Checkbox } from '$lib/components/ui/checkbox';
	import * as Dialog from '$lib/components/ui/dialog';
	import { Input } from '$lib/components/ui/input';
	import * as RadioGroup from '$lib/components/ui/radio-group';
	import type { QuestionKanaTemplateMetadata } from '../../domain/entities/question-kana-template.entity';
	import type { QuestionAdminFormQuestion } from '../models/question-admin-content-form.model';
	import QuestionPreview from './question-admin-question-preview.svelte';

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
	const pickedTemplates = $state<Record<string, string>>({});
	const templateLabels = $derived(
		new Map(templates.map((template) => [String(template.id), templateOption(template).label]))
	);
	let open = $state(false);
	let draft = $state<QuestionAdminFormQuestion>();
	let editingIndex = $state<number | null>(null);
	let trigger: HTMLElement;

	function templateOption(template: QuestionKanaTemplateMetadata): AsyncSelectOption {
		return {
			value: String(template.id),
			label: `${template.script} ${template.character} · ${template.romaji} (${template.source_version})`
		};
	}

	function templateLabel(templateId: string | null) {
		return templateId ? (pickedTemplates[templateId] ?? templateLabels.get(templateId)) : undefined;
	}

	async function searchTemplates(search: string) {
		const { items } = await questionKanaTemplatesUseCase.list({ page: 1, limit: 20, search });
		return items.map(templateOption);
	}

	function openEditor(button: HTMLElement, index?: number) {
		trigger = button;
		editingIndex = index ?? null;
		if (index === undefined) {
			const writing = skill === 'writing';
			draft = {
				question_type: writing ? 'stroke_writing' : 'multiple_choice',
				prompt_text: '',
				stimulus_text: '',
				stimulus_media_url: null,
				explanation: '',
				points: 1,
				stroke_template_id: null,
				show_writing_guide: true,
				options: writing
					? []
					: [
							{ label: '', media_url: null, is_correct: true },
							{ label: '', media_url: null, is_correct: false }
						]
			};
		} else {
			const question = questions[index];
			draft = { ...question, options: question.options?.map((option) => ({ ...option })) ?? [] };
		}
		open = true;
	}

	function applyQuestion(event: SubmitEvent) {
		event.preventDefault();
		if (!draft || !open) return;
		if (editingIndex === null) questions.push(draft);
		else Object.assign(questions[editingIndex], draft);
		open = false;
	}
</script>

<section class="space-y-3 pt-6" aria-labelledby={`${id}-questions`}>
	<h2 id={`${id}-questions`} class="text-xl font-semibold">Soal ({questions.length})</h2>
	{#each questions as question, index (question)}
		<QuestionPreview
			{question}
			number={index + 1}
			templateLabel={templateLabel(question.stroke_template_id)}
		>
			{#snippet actions()}
				<Button
					variant="ghost"
					size="sm"
					type="button"
					aria-label={`Edit soal ${index + 1}`}
					onclick={(event) => openEditor(event.currentTarget, index)}
				>
					<Pencil class="size-4" aria-hidden="true" /> Edit
				</Button>
				<Button
					variant="ghost"
					size="icon-sm"
					type="button"
					aria-label={`Hapus soal ${index + 1}`}
					onclick={() => questions.splice(index, 1)}
				>
					<Trash class="size-4 text-destructive" aria-hidden="true" />
				</Button>
			{/snippet}
		</QuestionPreview>
	{:else}
		<p class="rounded-xl border border-dashed p-5 text-center text-sm text-muted-foreground">
			Belum ada soal. Klik Tambah Soal untuk memulai.
		</p>
	{/each}
	<Button
		type="button"
		variant="outline"
		class="w-full"
		onclick={(event) => openEditor(event.currentTarget)}
	>
		<Plus class="size-4" aria-hidden="true" /> Tambah Soal
	</Button>
</section>

<Dialog.Root bind:open>
	<Dialog.Content
		class="flex max-h-[calc(100dvh-2rem)] flex-col gap-0 overflow-hidden p-0 sm:max-w-2xl"
		onInteractOutside={(event) => event.preventDefault()}
		onCloseAutoFocus={(event) => {
			event.preventDefault();
			draft = undefined;
			trigger.focus();
		}}
	>
		<Dialog.Header class="shrink-0 border-b px-5 py-4 pr-12 text-left">
			<Dialog.Title>
				{editingIndex === null ? 'Tambah Soal' : `Edit Soal ${editingIndex + 1}`}
			</Dialog.Title>
			<Dialog.Description>
				Perubahan masuk ke daftar soal. Simpan draft untuk menyimpan question set.
			</Dialog.Description>
		</Dialog.Header>
		{#if draft}
			{@const question = draft}
			<form class="flex min-h-0 flex-col" onsubmit={applyQuestion}>
				<div class="min-h-0 space-y-4 overflow-y-auto overscroll-contain px-5 py-4">
					<label class="block text-sm font-medium">
						Instruksi
						<Input bind:value={question.prompt_text} class="mt-1.5 h-10" />
					</label>
					<div class="grid gap-3 sm:grid-cols-2">
						<label class="block text-sm font-medium">
							Stimulus teks
							<Input bind:value={question.stimulus_text} class="mt-1.5 h-10" />
						</label>
						<label class="block text-sm font-medium">
							URL media stimulus
							<Input
								type="url"
								value={question.stimulus_media_url ?? ''}
								oninput={(event) =>
									(question.stimulus_media_url = event.currentTarget.value || null)}
								class="mt-1.5 h-10"
							/>
						</label>
					</div>
					<div class="grid gap-3 sm:grid-cols-[7rem_minmax(0,1fr)]">
						<label class="block text-sm font-medium">
							Poin
							<Input bind:value={question.points} type="number" min="1" class="mt-1.5 h-10" />
						</label>
						<label class="block text-sm font-medium">
							Penjelasan
							<Input bind:value={question.explanation} class="mt-1.5 h-10" />
						</label>
					</div>
					{#if question.question_type === 'stroke_writing'}
						{@const templateId = question.stroke_template_id}
						<ManagementAsyncSelect
							id={`${id}-template`}
							label="Template kana"
							placeholder="Cari template kana..."
							value={templateId
								? { value: templateId, label: templateLabel(templateId) ?? templateId }
								: null}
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
						<div class="space-y-2 border-t pt-3">
							<p class="text-sm font-medium">Pilihan jawaban</p>
							<p class="text-xs text-muted-foreground">Tandai pilihan yang benar.</p>
							<RadioGroup.Root
								value={String(question.options.findIndex((option) => option.is_correct))}
								onValueChange={(value) =>
									question.options.forEach(
										(option, index) => (option.is_correct = String(index) === value)
									)}
								aria-label="Jawaban benar"
							>
								{#each question.options as option, index (option)}
									<div
										class="grid min-w-0 grid-cols-[auto_minmax(0,1fr)_auto] items-center gap-2 rounded-md border bg-muted/40 p-2"
									>
										<RadioGroup.Item
											value={String(index)}
											aria-label={`Jawaban benar pilihan ${index + 1}`}
										/>
										<div class="min-w-0 space-y-2">
											<Input
												bind:value={option.label}
												aria-label={`Pilihan ${index + 1}`}
												placeholder={`Pilihan ${index + 1}`}
											/>
											<Input
												type="url"
												value={option.media_url ?? ''}
												oninput={(event) => (option.media_url = event.currentTarget.value || null)}
												aria-label={`URL media pilihan ${index + 1}`}
												placeholder="URL media pilihan (opsional)"
											/>
										</div>
										<Button
											variant="ghost"
											size="icon-sm"
											type="button"
											aria-label={`Hapus pilihan ${index + 1}`}
											onclick={() => question.options.splice(index, 1)}
										>
											<Trash class="size-4 text-destructive" aria-hidden="true" />
										</Button>
									</div>
								{/each}
							</RadioGroup.Root>
							<Button
								type="button"
								variant="outline"
								size="sm"
								onclick={() =>
									question.options.push({ label: '', media_url: null, is_correct: false })}
							>
								<Plus class="size-4" aria-hidden="true" /> Tambah pilihan
							</Button>
						</div>
					{/if}
				</div>
				<Dialog.Footer class="mx-0 mb-0 shrink-0 flex-row justify-end border-t px-5 py-3">
					<Button variant="outline" type="button" onclick={() => (open = false)}>Batal</Button>
					<Button type="submit">Simpan Soal</Button>
				</Dialog.Footer>
			</form>
		{/if}
	</Dialog.Content>
</Dialog.Root>
