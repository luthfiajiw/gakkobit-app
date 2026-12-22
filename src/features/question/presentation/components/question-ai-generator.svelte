<script lang="ts">
	import { generateQuestions } from '$dependencies/question.dependency';
	import AIGenerationDialog from '$lib/components/ai-generation-dialog.svelte';
	import AISourceFile from '$lib/components/ai-source-file.svelte';
	import { Input } from '$lib/components/ui/input';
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
		disabled
	}: {
		title: string;
		questions: QuestionAdminFormQuestion[];
		apply: (questions: QuestionAdminFormQuestion[]) => void;
		disabled: boolean;
	} = $props();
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
	<label class="grid gap-1">
		Sumber materi
		<select bind:value={source} class="h-9 rounded-md border bg-background px-2">
			<option value="topic">Topik</option>
			<option value="text">Teks materi</option>
		</select>
	</label>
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
		<label class="grid gap-1">
			Level
			<select bind:value={level} class="h-9 rounded-md border bg-background px-2">
				{#each [...aiLevels, 'KANA'] as value (value)}<option {value}>{value}</option>{/each}
			</select>
		</label>
		<label class="grid gap-1">
			Kesulitan
			<select bind:value={difficulty} class="h-9 rounded-md border bg-background px-2">
				{#each aiDifficulty as option (option.value)}<option value={option.value}>
						{option.label}
					</option>{/each}
			</select>
		</label>
		<label class="grid gap-1">
			Jumlah soal <Input bind:value={count} type="number" min={1} max={20} required />
		</label>
		<label class="grid gap-1">
			Pilihan per soal <Input bind:value={options} type="number" min={2} max={4} required />
		</label>
	</div>
	<label class="grid gap-1">
		Bahasa instruksi
		<select bind:value={language} class="h-9 rounded-md border bg-background px-2">
			<option value="id">Indonesia</option>
			<option value="ja">Jepang</option>
		</select>
	</label>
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
