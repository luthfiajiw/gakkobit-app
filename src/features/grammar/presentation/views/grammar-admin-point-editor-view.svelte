<script lang="ts">
	import { goto, invalidateAll } from '$app/navigation';
	import { resolve } from '$app/paths';
	import type { ResolvedPathname } from '$app/types';
	import { untrack } from 'svelte';
	import {
	generateGrammar,
	searchGrammarAdminTopics,
	type GrammarGenerationRequest,
	type GrammarGenerationResult,
	createGrammarAdminPointUseCase,
	listGrammarAdminPointsUseCase,
	updateGrammarAdminPointUseCase
} from '$dependencies/grammar.dependency';
	import AIGenerationDialog from '$lib/components/ai-generation-dialog.svelte';
	import AISourceFile from '$lib/components/ai-source-file.svelte';
	import { contentKey } from '$lib/http/ai-generation';
	import { sanitizeHtml } from '$lib/utils/sanitize-html';
	import ContentHtmlEditor from '$lib/components/content-html-editor.svelte';
	import ManagementPageHeader from '$lib/components/management-page-header.svelte';
	import ManagementSelect from '$lib/components/management-select.svelte';
	import ManagementAsyncSelect, {
		type AsyncSelectOption
	} from '$lib/components/management-async-select.svelte';
	import { Badge } from '$lib/components/ui/badge/index.js';
	import { Button } from '$lib/components/ui/button/index.js';
	import * as Card from '$lib/components/ui/card/index.js';
	import { Input } from '$lib/components/ui/input/index.js';
	import { Label } from '$lib/components/ui/label/index.js';
	import * as Select from '$lib/components/ui/select';
	import { Textarea } from '$lib/components/ui/textarea';
	import {
		GRAMMAR_LEVELS,
		GrammarApiError,
		type AdminGrammarPointDetail,
		type GrammarExamplePayload,
		type GrammarRelatedPointSummary
	} from '../../domain/entities/grammar.entity';
	import {
		buildGrammarPointPayload,
		createGrammarPointDraft,
		emptyGrammarExampleDraft,
		type GrammarAdminPointDraft
	} from '../models/grammar-admin-editor.model';
	import {
		CircleExclamationPoint as AlertCircle,
		ArrowLeft,
		CircleCheck as CheckCircle2,
		LoaderCircle,
		Plus,
		RefreshCw,
		Save,
		Trash as Trash2
	} from '@lucide/svelte';

	interface Props {
		point: AdminGrammarPointDetail | null;
	}

	let { point: initialPoint }: Props = $props();

	let currentPoint = $state<AdminGrammarPointDetail | null>(untrack(() => initialPoint));
	let draft = $state<GrammarAdminPointDraft>(
		createGrammarPointDraft(
			untrack(() => initialPoint),
			''
		)
	);
	let pickedTopic = $state<AsyncSelectOption | null>(null);
	let pickedRelated = $state<AsyncSelectOption[]>([]);
	let saving = $state(false);
	let conflictError = $state<string | null>(null);
	let formError = $state<string | null>(null);
	let fieldErrors = $state<Record<string, string>>({});
	let savedNotice = $state<string | null>(null);
	let aiPattern = $state('');
	let aiMode = $state<GrammarGenerationRequest['mode']>('full');
	const aiModeId = $props.id();
	const aiModes = [
		{ value: 'full', label: 'Lengkapi penjelasan dan tambah contoh' },
		{ value: 'examples', label: 'Tambah contoh dan latihan saja' }
	] satisfies { value: GrammarGenerationRequest['mode']; label: string }[];
	let aiCount = $state(5);
	let aiSource = $state('');

	function grammarRequest(): GrammarGenerationRequest {
		return {
			pattern: draft.pattern.trim() || aiPattern.trim(),
			level: draft.level || currentPoint?.level || 'N5',
			mode: aiMode,
			count: aiCount,
			source: aiSource.trim(),
			exclude: draft.examples
				.map((example) => example.japanese.trim())
				.filter(Boolean)
				.slice(0, 100)
		};
	}

	function applyGrammar(
		result: GrammarGenerationResult,
		examples: GrammarExamplePayload[],
		request: GrammarGenerationRequest
	) {
		if (draft.pattern.trim() && draft.pattern.trim() !== request.pattern) {
			throw new Error('Pola sudah berubah. Buat ulang hasil untuk pola yang terbaru.');
		}
		if ((draft.topicId || currentPoint) && draft.level && draft.level !== request.level) {
			throw new Error('Level pola sudah berubah. Gunakan hasil yang sesuai dengan level editor.');
		}
		const existing = new Set(draft.examples.map((example) => contentKey(example.japanese)));
		const additions = examples.filter((example) => !existing.has(contentKey(example.japanese)));
		if (!additions.length) throw new Error('Semua contoh terpilih sudah ada di editor.');
		draft.pattern ||= request.pattern;
		draft.level ||= request.level;
		if (!draft.meaningShort.trim()) draft.meaningShort = result.meaning_short;
		if (!draft.formulaRows.some((row) => row.trim()) && result.formula.length)
			draft.formulaRows = result.formula;
		if (!draft.explanationHtml.trim()) draft.explanationHtml = result.explanation_html;
		if (!draft.notesHtml.trim()) draft.notesHtml = result.notes_html;
		draft.examples = [
			...draft.examples.filter((example) =>
				Object.values(example).some((value) => Boolean(value?.toString().trim()))
			),
			...additions.map((example) => ({
				...emptyGrammarExampleDraft(),
				japanese: example.japanese,
				indonesian: example.indonesian,
				highlightText: example.highlight_text,
				tokensText: example.tokens.join(' | '),
				distractorsText: example.distractors.join(' | '),
				furigana: example.furigana
			}))
		];
	}

	let lastKey = '';
	$effect(() => {
		const key = initialPoint ? `${initialPoint.id}:${initialPoint.version}` : 'new';
		if (key !== lastKey) {
			lastKey = key;
			currentPoint = initialPoint;
			draft = createGrammarPointDraft(initialPoint, '');
			pickedTopic = null;
			pickedRelated = [];
		}
	});

	function relatedOption({ id, level, pattern, meaning_short }: GrammarRelatedPointSummary) {
		return { value: id, label: `[${level}] ${pattern} — ${meaning_short}` };
	}
	const selectedTopic = $derived.by(() => {
		const id = draft.topicId;
		if (!id) return null;
		if (pickedTopic?.value === id) return pickedTopic;
		return { value: id, label: currentPoint?.topic_title || id };
	});
	const relatedOptions = $derived(
		draft.relatedPointIds.map((id) => {
			const stored = currentPoint?.related_points?.find((point) => point.id === id);
			return (
				pickedRelated.find((option) => option.value === id) ??
				(stored ? relatedOption(stored) : { value: id, label: id })
			);
		})
	);
	async function searchRelated(search: string) {
		const { items } = await listGrammarAdminPointsUseCase.exec({ search, page: 1, limit: 20 });
		return items.filter((point) => point.id !== currentPoint?.id).map(relatedOption);
	}

	function addFormulaRow() {
		draft.formulaRows = [...draft.formulaRows, ''];
	}

	function removeFormulaRow(index: number) {
		draft.formulaRows = draft.formulaRows.filter((_, idx) => idx !== index);
	}

	function addExample() {
		draft.examples = [...draft.examples, emptyGrammarExampleDraft()];
	}

	function removeExample(index: number) {
		draft.examples = draft.examples.filter((_, idx) => idx !== index);
	}

	async function handleSave(event: SubmitEvent) {
		event.preventDefault();
		if (saving) return;
		saving = true;
		conflictError = null;
		formError = null;
		fieldErrors = {};
		savedNotice = null;

		try {
			const isUpdate = Boolean(currentPoint);
			const payload = buildGrammarPointPayload(draft, isUpdate);
			if (currentPoint) {
				const updated = await updateGrammarAdminPointUseCase.exec(currentPoint.id, payload);
				currentPoint = updated;
				lastKey = `${updated.id}:${updated.version}`;
				draft = createGrammarPointDraft(updated, updated.topic_id);
				savedNotice = `Pola “${updated.pattern}” berhasil disimpan (versi ${updated.version}).`;
			} else {
				const created = await createGrammarAdminPointUseCase.exec(payload);
				await goto(resolve('/(protected)/admin/bunpou/points/[id]', { id: created.id }));
			}
		} catch (cause) {
			if (cause instanceof GrammarApiError) {
				if (cause.status === 401) {
					await goto(resolve('/signin'));
					return;
				}
				if (cause.status === 409) {
					conflictError = cause.message;
					return;
				}
				formError = cause.message;
				fieldErrors = cause.fieldErrors;
			} else {
				formError = cause instanceof Error ? cause.message : 'Gagal menyimpan pola tata bahasa.';
			}
		} finally {
			saving = false;
		}
	}

	const backHref = `${resolve('/(protected)/admin/bunpou')}?tab=points` as ResolvedPathname;
</script>

<div class="flex flex-col space-y-6">
	<div>
		<Button href={backHref} variant="outline" size="sm" class="gap-1.5">
			<ArrowLeft class="size-4" />
			Kembali ke Daftar Pola
		</Button>
	</div>

	<ManagementPageHeader
		title={currentPoint ? `Edit Pola: ${currentPoint.pattern}` : 'Buat Pola Tata Bahasa'}
		description={currentPoint
			? `Versi ${currentPoint.version} · Bab: ${currentPoint.topic_title}`
			: 'Susun pola tata bahasa, rumus koneksi, penjelasan HTML, contoh kalimat, dan token latihan.'}
		class="items-start gap-3 sm:flex-nowrap"
	>
		{#snippet actions()}
			<AIGenerationDialog
				feature="grammar"
				title="Buat pola Bunpou dengan AI"
				disabled={saving}
				makeRequest={grammarRequest}
				generate={generateGrammar}
				items={(result) => result.examples}
				regenerate={async (request, _result, _item, all, signal) => {
					const { data } = await generateGrammar(
						{
							...request,
							mode: 'examples',
							count: 1,
							exclude: [...all.map((example) => example.japanese), ...request.exclude].slice(0, 100)
						},
						signal
					);
					return data.examples[0];
				}}
				apply={applyGrammar}
			>
				{#snippet fields()}
					{#if draft.pattern.trim()}
						<p>
							Pola: <strong lang="ja">{draft.pattern}</strong>
							·
							<strong>{draft.level || 'N5'}</strong>
						</p>
					{:else}
						<label class="grid gap-1">
							Pola Jepang <Input
								bind:value={aiPattern}
								required
								maxlength={160}
								placeholder="〜たいです"
							/>
						</label>
					{/if}
					<div class="grid gap-1">
						<label for={aiModeId}>Cakupan</label>
						<Select.Root
							type="single"
							items={aiModes}
							value={aiMode}
							onValueChange={(value) => {
								const option = aiModes.find((item) => item.value === value);
								if (option) aiMode = option.value;
							}}
						>
							<Select.Trigger id={aiModeId} class="h-9 w-full">
								<Select.Value />
							</Select.Trigger>
							<Select.Content>
								{#each aiModes as option (option.value)}
									<Select.Item value={option.value} label={option.label}>
										{option.label}
									</Select.Item>
								{/each}
							</Select.Content>
						</Select.Root>
					</div>
					<label class="grid gap-1">
						Jumlah contoh <Input type="number" bind:value={aiCount} required min={1} max={8} />
					</label>
					<label class="grid gap-1">
						Materi sumber (opsional) <Textarea bind:value={aiSource} maxlength={8000} rows={3} />
					</label>
					<AISourceFile maxLength={8000} onImport={(value) => (aiSource = value)} />
				{/snippet}
				{#snippet preview(result: GrammarGenerationResult)}
					{#if result.meaning_short}
						<div class="rounded-lg border p-3">
							<p class="font-medium">{result.meaning_short}</p>
							<p>{result.formula.join(' · ')}</p>
							<!-- eslint-disable-next-line svelte/no-at-html-tags -->
							<div>{@html sanitizeHtml(result.explanation_html)}</div>
							<!-- eslint-disable-next-line svelte/no-at-html-tags -->
							<div>{@html sanitizeHtml(result.notes_html)}</div>
						</div>
					{/if}
				{/snippet}
				{#snippet itemPreview(example: GrammarExamplePayload)}
					<p lang="ja">{example.japanese}</p>
					<p>{example.indonesian}</p>
					<p class="text-muted-foreground">{example.tokens.join(' / ')}</p>
					{#if example.distractors.length}<p>Pengecoh: {example.distractors.join(' / ')}</p>{/if}
				{/snippet}
			</AIGenerationDialog>
		{/snippet}
	</ManagementPageHeader>

	{#if conflictError}
		<div
			class="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-amber-300 bg-amber-50 p-4 text-sm text-amber-950 dark:border-amber-800 dark:bg-amber-950/40 dark:text-amber-200"
			role="alert"
		>
			<div class="flex items-center gap-2.5">
				<AlertCircle class="size-5 shrink-0" />
				<span>{conflictError}</span>
			</div>
			<Button
				type="button"
				size="sm"
				variant="outline"
				onclick={() => void invalidateAll()}
				class="gap-1.5"
			>
				<RefreshCw class="size-3.5" />
				Muat Ulang Data Terbaru
			</Button>
		</div>
	{/if}

	{#if formError}
		<div
			class="flex items-center gap-2.5 rounded-xl border border-destructive/30 bg-destructive/10 p-4 text-sm text-destructive"
			role="alert"
		>
			<AlertCircle class="size-5 shrink-0" />
			<span>{formError}</span>
		</div>
	{/if}

	{#if savedNotice}
		<div
			class="flex items-center gap-2.5 rounded-xl border border-emerald-200 bg-emerald-50 p-4 text-sm text-emerald-900 dark:border-emerald-900 dark:bg-emerald-950/40 dark:text-emerald-200"
			role="status"
		>
			<CheckCircle2 class="size-5 shrink-0" />
			<span>{savedNotice}</span>
		</div>
	{/if}

	<form onsubmit={handleSave} class="flex flex-col gap-6">
		<!-- Core Metadata -->
		<Card.Root>
			<Card.Header class="border-b pb-4">
				<Card.Title class="text-lg">Informasi Pola</Card.Title>
			</Card.Header>
			<Card.Content class="flex flex-col gap-5 pt-5">
				<div class="grid grid-cols-1 gap-4 sm:grid-cols-3">
					<div class="space-y-1.5 sm:col-span-2">
						<ManagementAsyncSelect
							id="point-topic"
							label="Bab Tata Bahasa"
							placeholder="Cari bab..."
							value={selectedTopic}
							search={searchGrammarAdminTopics}
							onValueChange={(option) => {
								pickedTopic = option;
								draft.topicId = option?.value ?? '';
							}}
						/>
						{#if fieldErrors.topic_id}
							<p class="text-xs text-destructive">{fieldErrors.topic_id}</p>
						{/if}
					</div>

					<div class="space-y-1.5">
						<Label for="point-level">Level (opsional, ikut bab)</Label>
						<ManagementSelect
							aria-label="Level JLPT"
							value={draft.level}
							options={[
								{ value: '', label: 'Ikuti level bab' },
								...GRAMMAR_LEVELS.map((value) => ({ value, label: value }))
							]}
							class="h-10 w-full bg-background"
							onchange={(val: string) => (draft.level = val)}
						/>
						{#if fieldErrors.level}
							<p class="text-xs text-destructive">{fieldErrors.level}</p>
						{/if}
					</div>
				</div>

				<div class="grid grid-cols-1 gap-4 sm:grid-cols-12">
					<div class="space-y-1.5 sm:col-span-5">
						<Label for="point-pattern">Pola Kalimat</Label>
						<Input id="point-pattern" placeholder="mis. 〜てもいい" bind:value={draft.pattern} />
						{#if fieldErrors.pattern}
							<p class="text-xs text-destructive">{fieldErrors.pattern}</p>
						{/if}
					</div>

					<div class="space-y-1.5 sm:col-span-5">
						<Label for="point-meaning">Arti Singkat</Label>
						<Input
							id="point-meaning"
							placeholder="mis. Boleh melakukan ..."
							bind:value={draft.meaningShort}
						/>
						{#if fieldErrors.meaning_short}
							<p class="text-xs text-destructive">{fieldErrors.meaning_short}</p>
						{/if}
					</div>

					<div class="space-y-1.5 sm:col-span-2">
						<Label for="point-order">Urutan</Label>
						<Input id="point-order" type="number" min={1} bind:value={draft.orderIndex} />
						{#if fieldErrors.order_index}
							<p class="text-xs text-destructive">{fieldErrors.order_index}</p>
						{/if}
					</div>
				</div>

				<!-- Formula Rows -->
				<div class="space-y-2">
					<div class="flex items-center justify-between">
						<Label>Rumus Koneksi</Label>
						<Button
							type="button"
							variant="outline"
							size="sm"
							onclick={addFormulaRow}
							class="h-8 gap-1 text-xs"
						>
							<Plus class="size-3.5" />
							Tambah Baris Rumus
						</Button>
					</div>
					<div class="space-y-2">
						{#each draft.formulaRows, idx (idx)}
							<div class="flex items-center gap-2">
								<Input
									aria-label={`Rumus koneksi ${idx + 1}`}
									placeholder="mis. KK bentuk て + もいい"
									bind:value={draft.formulaRows[idx]}
								/>
								<Button
									type="button"
									variant="ghost"
									size="icon"
									onclick={() => removeFormulaRow(idx)}
									aria-label={`Hapus rumus ${idx + 1}`}
									class="text-destructive hover:bg-destructive/10"
								>
									<Trash2 class="size-4" />
								</Button>
							</div>
						{/each}
					</div>
				</div>

				<label class="flex cursor-pointer items-start gap-3 rounded-xl border bg-muted/30 p-3.5">
					<input
						type="checkbox"
						bind:checked={draft.isPublished}
						class="mt-0.5 size-4 rounded border-border accent-primary"
					/>
					<span class="space-y-0.5 text-sm">
						<span class="block font-semibold text-foreground">Publikasikan Pola ke Siswa</span>
						<span class="block text-xs text-muted-foreground">
							Pola tampil ke siswa bila bab induk dan pola sama-sama berstatus terpublikasi.
						</span>
					</span>
				</label>
			</Card.Content>
		</Card.Root>

		<!-- Explanation & Notes HTML Editors -->
		<Card.Root>
			<Card.Header class="border-b pb-4">
				<Card.Title class="text-lg">Penjelasan &amp; Catatan (HTML)</Card.Title>
			</Card.Header>
			<Card.Content class="flex flex-col gap-6 pt-5">
				<ContentHtmlEditor
					id="grammar-explanation-html"
					label="Penjelasan Pola"
					bind:value={draft.explanationHtml}
					heightClass="h-56"
				/>
				<ContentHtmlEditor
					id="grammar-notes-html"
					label="Catatan Tambahan / Pengecualian (opsional)"
					bind:value={draft.notesHtml}
					heightClass="h-40"
				/>
			</Card.Content>
		</Card.Root>

		<!-- Examples Editor -->
		<Card.Root>
			<Card.Header class="flex flex-row items-center justify-between gap-3 border-b pb-4">
				<div>
					<Card.Title class="text-lg">Contoh Kalimat &amp; Token Latihan</Card.Title>
					<Card.Description>
						Pisahkan chip token dengan tanda <code>|</code>
						(contoh:
						<code>ここ | で | 食べて | も | いい | です</code>
						). Minimal 4 token untuk otomatis menghasilkan soal ★ gaya JLPT.
					</Card.Description>
				</div>
				<Button type="button" variant="outline" size="sm" onclick={addExample} class="gap-1.5">
					<Plus class="size-4" />
					Tambah Contoh
				</Button>
			</Card.Header>
			<Card.Content class="flex flex-col gap-5 pt-5">
				{#each draft.examples as example, idx (idx)}
					<div class="flex flex-col gap-3 rounded-xl border bg-muted/20 p-4">
						<div class="flex items-center justify-between">
							<Badge variant="outline" class="text-xs font-semibold">Contoh #{idx + 1}</Badge>
							<Button
								type="button"
								variant="ghost"
								size="sm"
								onclick={() => removeExample(idx)}
								class="h-7 gap-1 text-xs text-destructive hover:bg-destructive/10"
							>
								<Trash2 class="size-3.5" />
								Hapus
							</Button>
						</div>

						<div class="grid grid-cols-1 gap-3 sm:grid-cols-2">
							<div class="space-y-1">
								<Label for={`ex-jp-${idx}`} class="text-xs">Kalimat Jepang</Label>
								<Input
									id={`ex-jp-${idx}`}
									placeholder="ここで食べてもいいです。"
									bind:value={example.japanese}
								/>
								{#if fieldErrors[`examples.${idx}.japanese`]}
									<p class="text-[11px] text-destructive">
										{fieldErrors[`examples.${idx}.japanese`]}
									</p>
								{/if}
							</div>
							<div class="space-y-1">
								<Label for={`ex-id-${idx}`} class="text-xs">Terjemahan Indonesia</Label>
								<Input
									id={`ex-id-${idx}`}
									placeholder="Boleh makan di sini."
									bind:value={example.indonesian}
								/>
								{#if fieldErrors[`examples.${idx}.indonesian`]}
									<p class="text-[11px] text-destructive">
										{fieldErrors[`examples.${idx}.indonesian`]}
									</p>
								{/if}
							</div>
						</div>

						<div class="grid grid-cols-1 gap-3 sm:grid-cols-4">
							<div class="space-y-1 sm:col-span-2">
								<Label for={`ex-hl-${idx}`} class="text-xs">
									Teks Sorotan Pola (highlight_text)
								</Label>
								<Input
									id={`ex-hl-${idx}`}
									placeholder="てもいい"
									bind:value={example.highlightText}
								/>
								{#if fieldErrors[`examples.${idx}.highlight_text`]}
									<p class="text-[11px] text-destructive">
										{fieldErrors[`examples.${idx}.highlight_text`]}
									</p>
								{/if}
							</div>
							<div class="space-y-1">
								<Label for={`ex-hs-${idx}`} class="text-xs">Indeks Mulai (opsional)</Label>
								<Input
									id={`ex-hs-${idx}`}
									type="number"
									min={0}
									placeholder="5"
									bind:value={example.highlightStartText}
								/>
							</div>
							<div class="space-y-1">
								<Label for={`ex-he-${idx}`} class="text-xs">Indeks Akhir (opsional)</Label>
								<Input
									id={`ex-he-${idx}`}
									type="number"
									min={1}
									placeholder="9"
									bind:value={example.highlightEndText}
								/>
							</div>
						</div>
						{#if fieldErrors[`examples.${idx}.highlight`] || fieldErrors[`examples.${idx}.highlight_start`]}
							<p class="text-[11px] text-destructive">
								{fieldErrors[`examples.${idx}.highlight`] ||
									fieldErrors[`examples.${idx}.highlight_start`]}
							</p>
						{/if}

						<div class="grid grid-cols-1 gap-3 sm:grid-cols-2">
							<div class="space-y-1">
								<Label for={`ex-tokens-${idx}`} class="text-xs">
									Token Susun Kalimat (pisahkan dengan <code>|</code>
									)
								</Label>
								<Input
									id={`ex-tokens-${idx}`}
									placeholder="ここ | で | 食べて | も | いい | です"
									bind:value={example.tokensText}
								/>
							</div>
							<div class="space-y-1">
								<Label for={`ex-dist-${idx}`} class="text-xs">
									Chip Pengecoh / Distractors (pisahkan dengan <code>|</code>
									)
								</Label>
								<Input
									id={`ex-dist-${idx}`}
									placeholder="は | を"
									bind:value={example.distractorsText}
								/>
							</div>
						</div>
					</div>
				{/each}
			</Card.Content>
		</Card.Root>

		<!-- Related Points Picker -->
		<Card.Root>
			<Card.Header class="border-b pb-4">
				<Card.Title class="text-lg">
					Pola Terkait ({draft.relatedPointIds.length} dipilih)
				</Card.Title>
			</Card.Header>
			<Card.Content class="flex flex-col gap-3 pt-4">
				<ManagementAsyncSelect
					id="point-related"
					label="Cari dan pilih pola terkait"
					placeholder="Cari pola terkait..."
					multiple
					value={relatedOptions}
					search={searchRelated}
					onValueChange={(options) => {
						pickedRelated = options;
						draft.relatedPointIds = options.map((option) => option.value);
					}}
				/>
				{#if fieldErrors.related_point_ids}
					<p class="text-xs text-destructive">{fieldErrors.related_point_ids}</p>
				{/if}
			</Card.Content>
		</Card.Root>

		<div class="flex justify-end">
			<Button type="submit" disabled={saving} class="min-w-44 gap-2">
				{#if saving}
					<LoaderCircle class="size-4 animate-spin" />
					Menyimpan...
				{:else}
					<Save class="size-4" />
					{currentPoint ? 'Simpan Perubahan' : 'Buat Pola'}
				{/if}
			</Button>
		</div>
	</form>
</div>
