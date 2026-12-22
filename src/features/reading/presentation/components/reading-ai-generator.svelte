<script lang="ts">
	import { generateReading } from '$dependencies/reading.dependency';
	import AIGenerationDialog from '$lib/components/ai-generation-dialog.svelte';
	import AISourceFile from '$lib/components/ai-source-file.svelte';
	import { Input } from '$lib/components/ui/input';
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
	let mode = $state<ReadingGenerationRequest['mode']>('full');
	let level = $state('');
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
		['short_story', 'Cerita pendek'],
		['announcement', 'Pengumuman'],
		['email', 'Email'],
		['article', 'Artikel'],
		['dialogue', 'Dialog'],
		['information', 'Teks informasi']
	];

	function makeRequest(): ReadingGenerationRequest {
		if (mode === 'questions' && !body.trim())
			throw new Error('Isi teks bacaan di editor terlebih dahulu.');
		return {
			mode,
			level: mode === 'questions' ? currentLevel : level || currentLevel,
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
	<label class="grid gap-1">
		Mode
		<select bind:value={mode} class="h-9 rounded-md border bg-background px-2">
			<option value="full">Bacaan dan soal</option>
			<option value="passage">Bacaan saja</option>
			<option value="questions">Soal dari bacaan di editor</option>
		</select>
	</label>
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
			<label class="grid gap-1">
				Level
				<select bind:value={level} class="h-9 rounded-md border bg-background px-2">
					<option value="">{currentLevel} (level editor)</option>
					{#each aiLevels as value (value)}<option {value}>{value}</option>{/each}
				</select>
			</label>
			<label class="grid gap-1">
				Jenis bacaan
				<select bind:value={passageType} class="h-9 rounded-md border bg-background px-2">
					{#each passageTypes as [value, label] (value)}<option {value}>{label}</option>{/each}
				</select>
			</label>
		</div>
		<label class="grid gap-1">
			Jumlah paragraf <Input bind:value={paragraphs} type="number" min={1} max={8} required />
		</label>
		<label class="flex items-center gap-2">
			<input type="checkbox" bind:checked={translation} />
			Sertakan terjemahan
		</label>
	{/if}
	<label class="grid gap-1">
		Kesulitan
		<select bind:value={difficulty} class="h-9 rounded-md border bg-background px-2">
			{#each aiDifficulty as option (option.value)}<option value={option.value}>
					{option.label}
				</option>{/each}
		</select>
	</label>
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
