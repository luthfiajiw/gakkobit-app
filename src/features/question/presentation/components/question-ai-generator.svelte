<script lang="ts">
	import { generateQuestions } from '$dependencies/question.dependency';
	import AIGenerationDialog from '$lib/components/ai-generation-dialog.svelte';
	import AISourceFile from '$lib/components/ai-source-file.svelte';
	import { Input } from '$lib/components/ui/input';
	import * as Select from '$lib/components/ui/select';
	import { Textarea } from '$lib/components/ui/textarea';
	import { aiDifficulty, aiLevels, contentKey } from '$lib/http/ai-generation';
	import type {
		GeneratedQuestion,
		QuestionGenerationRequest
	} from '../../domain/entities/question-ai.entity';
	import type { QuestionAdminFormQuestion } from '../models/question-admin-content-form.model';

	let {
		title,
		questions,
		apply,
		disabled,
		aiJobId
	}: {
		title: string;
		questions: QuestionAdminFormQuestion[];
		apply: (questions: QuestionAdminFormQuestion[]) => void;
		disabled: boolean;
		aiJobId?: string;
	} = $props();
	const id = $props.id();
	const sourceItems = [
		{ value: 'topic', label: 'Topik' },
		{ value: 'text', label: 'Teks materi' }
	] satisfies { value: 'topic' | 'text'; label: string }[];
	const languageItems = [
		{ value: 'id', label: 'Indonesia' },
		{ value: 'ja', label: 'Jepang' }
	] satisfies { value: 'id' | 'ja'; label: string }[];
	const levelItems = [...aiLevels, 'KANA'].map((value) => ({ value, label: value }));
	const difficultyItems = [...aiDifficulty];

	let source = $state<'topic' | 'text'>('topic');
	let topic = $state('');
	let text = $state('');
	let level = $state('N5');
	let count = $state(10);
	let options = $state(4);
	let difficulty = $state('mixed');
	let language = $state<'id' | 'ja'>('id');
	let explanation = $state(true);
	let instructions = $state('');

	function key(question: Pick<GeneratedQuestion, 'prompt_text' | 'stimulus_text'>) {
		return `${question.prompt_text}\n${question.stimulus_text ?? ''}`;
	}

	function makeRequest(): QuestionGenerationRequest {
		return {
			source_type: source,
			...(source === 'topic'
				? { topic: topic.trim() || title.trim() }
				: { source_text: text.trim() }),
			level,
			count,
			difficulty,
			option_count: options,
			include_explanation: explanation,
			instruction_language: language,
			additional_instruction: instructions.trim(),
			exclude: questions.slice(0, 100).map(key)
		};
	}

	async function regenerate(
		request: QuestionGenerationRequest,
		_result: unknown,
		_item: GeneratedQuestion,
		all: GeneratedQuestion[],
		signal: AbortSignal
	) {
		const next = await generateQuestions(
			{ ...request, count: 1, exclude: [...all.map(key), ...request.exclude].slice(0, 100) },
			signal
		);
		return next.data.questions[0];
	}

	function applySelected(_result: unknown, selected: GeneratedQuestion[]) {
		const existing = new Set(questions.map((question) => contentKey(key(question))));
		const additions = selected.filter((question) => !existing.has(contentKey(key(question))));
		if (!additions.length) throw new Error('Semua soal terpilih sudah ada di editor.');
		apply(additions.map((question) => ({ ...question, explanation: question.explanation ?? '' })));
	}
</script>

{#snippet fields()}
	<div class="grid gap-1">
		<label for={`${id}-source`}>Sumber materi</label>
		<Select.Root
			type="single"
			items={sourceItems}
			value={source}
			onValueChange={(value) => {
				const option = sourceItems.find((item) => item.value === value);
				if (option) source = option.value;
			}}
		>
			<Select.Trigger id={`${id}-source`} class="h-9 w-full">
				<Select.Value />
			</Select.Trigger>
			<Select.Content>
				{#each sourceItems as option (option.value)}
					<Select.Item value={option.value} label={option.label}>{option.label}</Select.Item>
				{/each}
			</Select.Content>
		</Select.Root>
	</div>
	{#if source === 'topic'}
		<label class="grid gap-1">
			Topik <Input
				bind:value={topic}
				placeholder={title || 'Contoh: partikel dasar'}
				required={!title.trim()}
				maxlength={160}
			/>
		</label>
	{:else}
		<label class="grid gap-1">
			Teks materi <Textarea bind:value={text} required maxlength={8000} rows={5} />
		</label>
		<AISourceFile maxLength={8000} onImport={(value) => (text = value)} />
	{/if}
	<div class="grid grid-cols-2 gap-3">
		<div class="grid gap-1">
			<label for={`${id}-level`}>Level</label>
			<Select.Root type="single" items={levelItems} bind:value={level}>
				<Select.Trigger id={`${id}-level`} class="h-9 w-full">
					<Select.Value />
				</Select.Trigger>
				<Select.Content>
					{#each levelItems as option (option.value)}
						<Select.Item value={option.value} label={option.label}>{option.label}</Select.Item>
					{/each}
				</Select.Content>
			</Select.Root>
		</div>
		<div class="grid gap-1">
			<label for={`${id}-difficulty`}>Kesulitan</label>
			<Select.Root type="single" items={difficultyItems} bind:value={difficulty}>
				<Select.Trigger id={`${id}-difficulty`} class="h-9 w-full">
					<Select.Value />
				</Select.Trigger>
				<Select.Content>
					{#each difficultyItems as option (option.value)}
						<Select.Item value={option.value} label={option.label}>{option.label}</Select.Item>
					{/each}
				</Select.Content>
			</Select.Root>
		</div>
		<label class="grid gap-1">
			Jumlah soal <Input bind:value={count} type="number" min={1} max={20} required />
		</label>
		<label class="grid gap-1">
			Pilihan per soal <Input bind:value={options} type="number" min={2} max={4} required />
		</label>
	</div>
	<div class="grid gap-1">
		<label for={`${id}-language`}>Bahasa instruksi</label>
		<Select.Root
			type="single"
			items={languageItems}
			value={language}
			onValueChange={(value) => {
				const option = languageItems.find((item) => item.value === value);
				if (option) language = option.value;
			}}
		>
			<Select.Trigger id={`${id}-language`} class="h-9 w-full">
				<Select.Value />
			</Select.Trigger>
			<Select.Content>
				{#each languageItems as option (option.value)}
					<Select.Item value={option.value} label={option.label}>{option.label}</Select.Item>
				{/each}
			</Select.Content>
		</Select.Root>
	</div>
	<label class="grid gap-1">
		Instruksi tambahan (opsional) <Textarea bind:value={instructions} maxlength={500} />
	</label>
	<label class="flex items-center gap-2">
		<input type="checkbox" bind:checked={explanation} />
		Sertakan pembahasan
	</label>
{/snippet}

{#snippet itemPreview(question: GeneratedQuestion)}
	<p>{question.prompt_text}</p>
	<p lang="ja">{question.stimulus_text}</p>
	<ul class="list-disc pl-5">
		{#each question.options as option (option.label)}
			<li>{option.label}{option.is_correct ? ' — kunci jawaban' : ''}</li>
		{/each}
	</ul>
	{#if question.explanation}<p>{question.explanation}</p>{/if}
{/snippet}

<AIGenerationDialog
	feature="question"
	aiJobId={aiJobId ?? null}
	title="Buat soal dengan AI"
	{disabled}
	{fields}
	{makeRequest}
	generate={generateQuestions}
	items={(result) => result.questions}
	{itemPreview}
	{regenerate}
	apply={applySelected}
/>
