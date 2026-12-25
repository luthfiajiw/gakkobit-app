<script lang="ts">
	import { generateKotoba } from '$dependencies/kotoba.dependency';
	import AIGenerationDialog from '$lib/components/ai-generation-dialog.svelte';
	import AISourceFile from '$lib/components/ai-source-file.svelte';
	import { Input } from '$lib/components/ui/input';
	import * as Select from '$lib/components/ui/select';
	import { Textarea } from '$lib/components/ui/textarea';
	import { aiLevels, contentKey } from '$lib/http/ai-generation';
	import { kotobaTypes, kotobaTypeLabels, type KotobaType } from '$features/kotoba/domain/entities/kotoba.entity';
	import type {
		GeneratedVocabulary,
		KotobaGenerationRequest,
		KotobaGenerationResult
	} from '../../domain/entities/kotoba-ai.entity';

	let {
		title,
		currentLevel,
		vocabulary,
		isNew,
		disabled,
		apply
	}: {
		title: string;
		currentLevel: string;
		vocabulary: GeneratedVocabulary[];
		isNew: boolean;
		disabled: boolean;
		apply: (result: KotobaGenerationResult, request: KotobaGenerationRequest) => void;
	} = $props();

	const id = $props.id();
	const modeItems = [
		{ value: 'generate_topic', label: 'Isi topik dan kosakata' },
		{ value: 'generate_vocabulary', label: 'Tambah kosakata berdasarkan topik' },
		{ value: 'from_list', label: 'Lengkapi daftar kata' }
	] satisfies { value: KotobaGenerationRequest['mode']; label: string }[];
	const modes = $derived(isNew ? modeItems : modeItems.slice(1));
	const levels = aiLevels.map((value) => ({ value, label: value }));
	const levelItems = $derived([
		{ value: 'editor', label: `${currentLevel} (level editor)` },
		...levels
	]);

	let mode = $state<KotobaGenerationRequest['mode']>('generate_vocabulary');
	let topic = $state('');
	let level = $state('editor');
	let count = $state(15);
	let list = $state('');
	let source = $state('');
	let types = $state<KotobaType[]>([]);

	function key(word: GeneratedVocabulary) {
		return `${word.kanji}\n${word.hiragana}`;
	}

	function makeRequest(): KotobaGenerationRequest {
		const words = list
			.split(/\r?\n/)
			.map((word) => word.trim())
			.filter(Boolean);
		return {
			mode,
			level: level === 'editor' ? currentLevel : level,
			...(mode === 'from_list'
				? { words, count: words.length }
				: {
						topic: topic.trim() || title.trim(),
						source: source.trim(),
						count,
						types: [...types]
					}),
			exclude: vocabulary
				.filter((word) => word.kanji.trim())
				.slice(0, 200)
				.map(key)
		};
	}

	async function regenerate(
		request: KotobaGenerationRequest,
		_result: KotobaGenerationResult,
		item: GeneratedVocabulary,
		all: GeneratedVocabulary[],
		signal: AbortSignal
	) {
		const next = await generateKotoba(
			{
				...request,
				mode: request.mode === 'from_list' ? 'from_list' : 'generate_vocabulary',
				count: 1,
				words: request.mode === 'from_list' ? [item.kanji] : undefined,
				exclude: [
					...all.filter((word) => request.mode !== 'from_list' || word !== item).map(key),
					...request.exclude
				].slice(0, 200)
			},
			signal
		);
		return next.data.vocabulary[0];
	}

	function applySelected(
		result: KotobaGenerationResult,
		selected: GeneratedVocabulary[],
		request: KotobaGenerationRequest
	) {
		if (!isNew && request.level !== currentLevel)
			throw new Error('Level topik berubah. Buat hasil baru sesuai level editor.');
		const existing = new Set(vocabulary.map((word) => contentKey(key(word))));
		const additions = selected.filter((word) => !existing.has(contentKey(key(word))));
		if (!additions.length) throw new Error('Semua kosakata terpilih sudah ada di editor.');
		apply({ ...result, vocabulary: additions }, request);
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
	{#if isNew}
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
	{:else}
		<p>Level topik: {currentLevel}</p>
	{/if}
	{#if mode === 'from_list'}
		<label class="grid gap-1">
			Kata Jepang (satu per baris, maksimal 50)
			<Textarea required bind:value={list} maxlength={4050} rows={5} placeholder={'食べる\n飲む'} />
		</label>
		<AISourceFile maxLength={4050} onImport={(value) => (list = value)} />
	{:else}
		<label class="grid gap-1">
			Topik <Input
				bind:value={topic}
				placeholder={title || 'Contoh: makanan'}
				maxlength={160}
				required={!title.trim()}
			/>
		</label>
		<label class="grid gap-1">
			Materi sumber (opsional) <Textarea bind:value={source} maxlength={8000} rows={3} />
		</label>
		<AISourceFile maxLength={8000} onImport={(value) => (source = value)} />
		<label class="grid gap-1">
			Jumlah kosakata <Input bind:value={count} type="number" min={1} max={50} required />
		</label>
		<fieldset class="grid grid-cols-2 gap-2">
			<legend class="mb-2">Jenis kosakata (opsional)</legend>
			{#each kotobaTypes as value (value)}
				<label class="flex items-center gap-2">
					<input type="checkbox" bind:group={types} {value} />
					{kotobaTypeLabels[value]}
				</label>
			{/each}
		</fieldset>
	{/if}
{/snippet}

{#snippet preview(result: KotobaGenerationResult)}
	{#if result.title}
		<div class="rounded-lg border p-3">
			<strong>{result.title}</strong>
			<p>{result.description}</p>
		</div>
	{/if}
{/snippet}

{#snippet itemPreview(word: GeneratedVocabulary)}
	<p>
		<span lang="ja">{word.kanji} ・ {word.hiragana}</span>
		({word.romaji}) — {word.translation}
	</p>
	<p class="text-muted-foreground">{kotobaTypeLabels[word.type]}</p>
	<p lang="ja">{word.example.japanese}</p>
	<p>{word.example.indonesian}</p>
{/snippet}

<AIGenerationDialog
	feature="kotoba"
	title="Buat kosakata dengan AI"
	{disabled}
	{fields}
	{makeRequest}
	generate={generateKotoba}
	items={(result) => result.vocabulary}
	{preview}
	{itemPreview}
	{regenerate}
	apply={applySelected}
/>
