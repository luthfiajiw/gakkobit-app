<script lang="ts">
	import { generateReading } from '$dependencies/reading.dependency';
	import AIGenerationDialog from '$lib/components/ai-generation-dialog.svelte';
	import AISourceFile from '$lib/components/ai-source-file.svelte';
	import { Input } from '$lib/components/ui/input';
	import * as Select from '$lib/components/ui/select';
	import { Textarea } from '$lib/components/ui/textarea';
	import { aiDifficulty, aiLevels, contentKey } from '$lib/http/ai-generation';
	import type {
		GeneratedReadingQuestion,
		ReadingGenerationRequest,
		ReadingGenerationResult
	} from '../../domain/entities/reading-ai.entity';

	let {
		title,
		currentLevel,
		body,
		questions,
		disabled,
		apply
	}: {
		title: string;
		currentLevel: string;
		body: string;
		questions: string[];
		disabled: boolean;
		apply: (result: ReadingGenerationResult, request: ReadingGenerationRequest) => boolean | void;
	} = $props();
	const id = $props.id();
	const modes = [
		{ value: 'full', label: 'Bacaan dan soal' },
		{ value: 'passage', label: 'Bacaan saja' },
		{ value: 'questions', label: 'Soal dari bacaan di editor' }
	] satisfies { value: ReadingGenerationRequest['mode']; label: string }[];
	const levels = aiLevels.map((value) => ({ value, label: value }));
	const levelItems = $derived([
		{ value: 'editor', label: `${currentLevel} (level editor)` },
		...levels
	]);
	const difficultyItems = [...aiDifficulty];

	let mode = $state<ReadingGenerationRequest['mode']>('full');
	let level = $state('editor');
	let topic = $state('');
	let passageType = $state('short_story');
	let paragraphs = $state(2);
	let count = $state(4);
	let options = $state(4);
	let difficulty = $state('mixed');
	let translation = $state(true);
	let explanation = $state(true);
	let source = $state('');
	const passageTypes = [
		{ value: 'short_story', label: 'Cerita pendek' },
		{ value: 'announcement', label: 'Pengumuman' },
		{ value: 'email', label: 'Email' },
		{ value: 'article', label: 'Artikel' },
		{ value: 'dialogue', label: 'Dialog' },
		{ value: 'information', label: 'Teks informasi' }
	];

	function makeRequest(): ReadingGenerationRequest {
		if (mode === 'questions' && !body.trim())
			throw new Error('Isi teks bacaan di editor terlebih dahulu.');
		return {
			mode,
			level: mode === 'questions' || level === 'editor' ? currentLevel : level,
			...(mode === 'questions'
				? { body_raw: body.trim(), exclude: questions.slice(0, 100) }
				: {
						topic: topic.trim() || title.trim(),
						passage_type: passageType,
						paragraph_count: paragraphs,
						source: source.trim()
					}),
			...(mode === 'passage' ? {} : { question_count: count, option_count: options }),
			difficulty,
			include_translation: mode !== 'questions' && translation,
			include_explanation: mode !== 'passage' && explanation
		};
	}

	async function regenerate(
		request: ReadingGenerationRequest,
		result: ReadingGenerationResult,
		_item: GeneratedReadingQuestion,
		all: GeneratedReadingQuestion[],
		signal: AbortSignal
	) {
		const next = await generateReading(
			{
				mode: 'questions',
				level: request.level,
				body_raw: request.body_raw ?? result.body_raw,
				question_count: 1,
				option_count: request.option_count,
				difficulty: request.difficulty,
				include_explanation: request.include_explanation,
				include_translation: false,
				exclude: [...all.map((question) => question.prompt_text), ...(request.exclude ?? [])].slice(
					0,
					100
				)
			},
			signal
		);
		return next.data.questions[0];
	}

	function applySelected(
		result: ReadingGenerationResult,
		selected: GeneratedReadingQuestion[],
		request: ReadingGenerationRequest
	) {
		if (request.mode !== 'questions') return apply({ ...result, questions: selected }, request);
		if (request.body_raw !== body.trim() || request.level !== currentLevel) {
			throw new Error('Level atau teks bacaan sudah berubah. Buat ulang soal untuk teks terbaru.');
		}
		const existing = new Set(questions.map(contentKey));
		const additions = selected.filter((q) => !existing.has(contentKey(q.prompt_text)));
		if (!additions.length) throw new Error('Semua soal terpilih sudah ada di editor.');
		return apply({ ...result, questions: additions }, request);
	}
</script>

{#snippet fields()}
	<div class="grid gap-1">
		<label for={`${id}-mode`}>Mode</label>
		<Select.Root
			type="single"
			items={modes}
			value={mode}
			onValueChange={(value) => {
				const option = modes.find((item) => item.value === value);
				if (option) mode = option.value;
			}}
		>
			<Select.Trigger id={`${id}-mode`} class="h-9 w-full">
				<Select.Value />
			</Select.Trigger>
			<Select.Content>
				{#each modes as option (option.value)}
					<Select.Item value={option.value} label={option.label}>{option.label}</Select.Item>
				{/each}
			</Select.Content>
		</Select.Root>
	</div>
	{#if mode === 'questions'}
		<p>Gunakan teks dari editor sebagai sumber. Level: {currentLevel}.</p>
	{:else}
		<label class="grid gap-1">
			Topik <Input
				bind:value={topic}
				placeholder={title || 'Contoh: rencana akhir pekan'}
				required={!title.trim()}
				maxlength={160}
			/>
		</label>
		<label class="grid gap-1">
			Materi sumber (opsional) <Textarea bind:value={source} maxlength={8000} rows={3} />
		</label>
		<AISourceFile maxLength={8000} onImport={(value) => (source = value)} />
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
				<label for={`${id}-passage-type`}>Jenis bacaan</label>
				<Select.Root type="single" items={passageTypes} bind:value={passageType}>
					<Select.Trigger id={`${id}-passage-type`} class="h-9 w-full">
						<Select.Value />
					</Select.Trigger>
					<Select.Content>
						{#each passageTypes as option (option.value)}
							<Select.Item value={option.value} label={option.label}>{option.label}</Select.Item>
						{/each}
					</Select.Content>
				</Select.Root>
			</div>
		</div>
		<label class="grid gap-1">
			Jumlah paragraf <Input bind:value={paragraphs} type="number" min={1} max={8} required />
		</label>
		<label class="flex items-center gap-2">
			<input type="checkbox" bind:checked={translation} />
			Sertakan terjemahan
		</label>
	{/if}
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
	{#if mode !== 'passage'}
		<div class="grid grid-cols-2 gap-3">
			<label class="grid gap-1">
				Jumlah soal <Input bind:value={count} type="number" min={1} max={10} required />
			</label>
			<label class="grid gap-1">
				Pilihan per soal <Input bind:value={options} type="number" min={2} max={6} required />
			</label>
		</div>
		<label class="flex items-center gap-2">
			<input type="checkbox" bind:checked={explanation} />
			Sertakan pembahasan
		</label>
	{/if}
{/snippet}

{#snippet preview(result: ReadingGenerationResult)}
	{#if result.body_raw}
		<div class="grid gap-3 rounded-lg border p-3">
			<strong>{result.title}</strong>
			<p lang="ja" class="whitespace-pre-wrap">{result.body_raw}</p>
			{#each result.translations as text, index (index)}<p>{text}</p>{/each}
		</div>
	{/if}
{/snippet}

{#snippet itemPreview(question: GeneratedReadingQuestion)}
	<p>{question.prompt_text}</p>
	<ul class="list-disc pl-5">
		{#each question.options as option, index (index)}<li>
				{option.label}{index === question.correct_index ? ' — kunci jawaban' : ''}
			</li>{/each}
	</ul>
	{#if question.explanation}<p>{question.explanation}</p>{/if}
	<p>
		Kutipan: <span lang="ja">{question.evidence}</span>
	</p>
{/snippet}

<AIGenerationDialog
	feature="reading"
	title="Buat materi Dokkai dengan AI"
	{disabled}
	{fields}
	{makeRequest}
	generate={generateReading}
	items={(result) => result.questions}
	{preview}
	{itemPreview}
	{regenerate}
	apply={applySelected}
	canApply={(selected, result) => Boolean(result.body_raw) || selected.length > 0}
/>
