<script lang="ts">
	import { goto, invalidateAll } from '$app/navigation';
	import { resolve } from '$app/paths';
	import { untrack } from 'svelte';
	import {
	generateKanji,
	type KanjiGenerationRequest,
	type KanjiGenerationResult,
	listKanjiAdminRadicalsUseCase,
	updateKanjiAdminUseCase
} from '$dependencies/kanji.dependency';
	import AIGenerationDialog from '$lib/components/ai-generation-dialog.svelte';
	import { contentKey } from '$lib/http/ai-generation';
	import ManagementPageHeader from '$lib/components/management-page-header.svelte';
	import ManagementSelect from '$lib/components/management-select.svelte';
	import ManagementAsyncSelect, {
		type AsyncSelectOption
	} from '$lib/components/management-async-select.svelte';
	import { createLazyOptionSearch } from '$lib/models/lazy-option-search';
	import { Badge } from '$lib/components/ui/badge/index.js';
	import { Button } from '$lib/components/ui/button/index.js';
	import * as Card from '$lib/components/ui/card/index.js';
	import { Input } from '$lib/components/ui/input/index.js';
	import { Label } from '$lib/components/ui/label/index.js';
	import {
		KANJI_LEVELS,
		KanjiApiError,
		type AdminKanjiDetail,
		type KanjiManualExampleInput,
		type KanjiRadical
	} from '../../domain/entities/kanji.entity';
	import KanjiStrokeAnimator from '../components/kanji-stroke-animator.svelte';
	import {
		buildUpdateKanjiPayload,
		createKanjiAdminEditorDraft,
		parseCommaOrLineList,
		type KanjiAdminEditorDraft
	} from '../models/kanji-admin-editor.model';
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
		detail: AdminKanjiDetail;
	}

	let { detail: initialDetail }: Props = $props();

	let currentDetail = $state<AdminKanjiDetail>(untrack(() => initialDetail));
	let draft = $state<KanjiAdminEditorDraft>(
		createKanjiAdminEditorDraft(untrack(() => initialDetail))
	);
	let saving = $state(false);
	let conflictError = $state<string | null>(null);
	let formError = $state<string | null>(null);
	let fieldErrors = $state<Record<string, string>>({});
	let savedNotice = $state<string | null>(null);
	let pickedRadical = $state<AsyncSelectOption | null>(null);
	let aiCount = $state(6);
	let aiAddMeanings = $state(true);

	function applyKanji(
		result: KanjiGenerationResult,
		examples: KanjiManualExampleInput[],
		request: KanjiGenerationRequest
	) {
		if (request.id !== currentDetail.id)
			throw new Error('Draf AI ini dibuat untuk entri Kanji lain.');
		const existing = new Set(draft.manualExamples.map((example) => contentKey(example.word)));
		const added = examples.filter((example) => !existing.has(contentKey(example.word)));
		const meanings = new Set(parseCommaOrLineList(draft.meaningsIdText).map(contentKey));
		const newMeanings = aiAddMeanings
			? result.meanings_id.filter((meaning) => !meanings.has(contentKey(meaning)))
			: [];
		if (!added.length && !newMeanings.length)
			throw new Error('Semua saran terpilih sudah ada di editor.');
		if (newMeanings.length) {
			draft.meaningsIdText = [draft.meaningsIdText.trim(), ...newMeanings]
				.filter(Boolean)
				.join(', ');
		}
		if (!added.length) return;
		draft.manualExamples = [
			...draft.manualExamples.filter(
				(example) => example.word.trim() || example.reading.trim() || example.meaning_id.trim()
			),
			...added
		];
	}

	let lastDetailKey = '';
	$effect(() => {
		const key = `${initialDetail.id}:${initialDetail.version}`;
		if (key !== lastDetailKey) {
			lastDetailKey = key;
			currentDetail = initialDetail;
			draft = createKanjiAdminEditorDraft(initialDetail);
			pickedRadical = null;
		}
	});

	function radicalOption(rad: KanjiRadical) {
		return {
			value: String(rad.id),
			label: `#${rad.id} ${rad.character}${rad.name_id ? ` — ${rad.name_id}` : ''} (${rad.stroke_count} goresan)`
		};
	}
	const searchRadicals = createLazyOptionSearch(async () =>
		(await listKanjiAdminRadicalsUseCase.exec()).map(radicalOption)
	);
	const selectedRadical = $derived.by(() => {
		const id = draft.radicalId;
		if (!id) return null;
		if (pickedRadical?.value === id) return pickedRadical;
		return currentDetail.radical ? radicalOption(currentDetail.radical) : { value: id, label: id };
	});

	function addManualExample() {
		draft.manualExamples = [...draft.manualExamples, { word: '', reading: '', meaning_id: '' }];
	}

	function removeManualExample(index: number) {
		draft.manualExamples = draft.manualExamples.filter((_, idx) => idx !== index);
	}

	async function handleReloadLatest() {
		conflictError = null;
		formError = null;
		fieldErrors = {};
		await invalidateAll();
	}

	async function handleSave(event: SubmitEvent) {
		event.preventDefault();
		if (saving) return;

		saving = true;
		formError = null;
		conflictError = null;
		fieldErrors = {};
		savedNotice = null;

		try {
			const payload = buildUpdateKanjiPayload(draft);
			const updated = await updateKanjiAdminUseCase.exec(currentDetail.id, payload);
			currentDetail = updated;
			lastDetailKey = `${updated.id}:${updated.version}`;
			draft = createKanjiAdminEditorDraft(updated);
			savedNotice = `Kanji ${updated.character} berhasil disimpan (versi ${updated.version}).`;
		} catch (cause) {
			if (cause instanceof KanjiApiError) {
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
				formError = cause instanceof Error ? cause.message : 'Gagal menyimpan perubahan kanji.';
			}
		} finally {
			saving = false;
		}
	}
</script>

<div class="flex flex-col space-y-6">
	<div class="flex items-center gap-2">
		<Button href={resolve('/(protected)/admin/kanji')} variant="outline" size="sm" class="gap-1.5">
			<ArrowLeft class="size-4" />
			Kembali ke Daftar Kanji
		</Button>
	</div>

	<ManagementPageHeader
		title={`Edit Kanji ${currentDetail.character}`}
		description={`Versi ${currentDetail.version} · ${currentDetail.stroke_count} goresan${currentDetail.source_version ? ` · Sumber: ${currentDetail.source_version}` : ''}`}
		class="items-start gap-3 sm:flex-nowrap"
	>
		{#snippet actions()}
			{#if draft.isPublished}
				<Badge
					variant="outline"
					class="border-emerald-200 bg-emerald-50 text-xs font-semibold text-emerald-700 dark:border-emerald-900 dark:bg-emerald-950/40 dark:text-emerald-300"
				>
					Terpublikasi
				</Badge>
			{:else}
				<Badge variant="secondary" class="text-xs font-medium">Draft</Badge>
			{/if}
			<AIGenerationDialog
				feature="kanji"
				title="Buat contoh Kanji dengan AI"
				disabled={saving}
				makeRequest={() => ({
					id: currentDetail.id,
					level: draft.level || 'N5',
					count: aiCount,
					exclude: draft.manualExamples
						.map((example) => example.word)
						.filter(Boolean)
						.slice(0, 100)
				})}
				generate={generateKanji}
				items={(result) => result.examples}
				regenerate={async (request, _result, _item, all, signal) => {
					const { data } = await generateKanji(
						{
							...request,
							count: 1,
							exclude: [...all.map((example) => example.word), ...request.exclude].slice(0, 100)
						},
						signal
					);
					return data.examples[0];
				}}
				apply={applyKanji}
				canApply={(selected, result) =>
					selected.length > 0 || (aiAddMeanings && result.meanings_id.length > 0)}
			>
				{#snippet fields()}
					<p>
						Kanji <strong lang="ja">{currentDetail.character}</strong>
						· {draft.level || 'N5'}
					</p>
					<label class="grid gap-1">
						Jumlah contoh <Input type="number" bind:value={aiCount} min={1} max={12} required />
					</label>
				{/snippet}
				{#snippet preview(result: KanjiGenerationResult)}
					{#if result.meanings_id.length}
						<label class="flex items-start gap-2">
							<input type="checkbox" bind:checked={aiAddMeanings} />
							<span>Tambahkan saran arti: {result.meanings_id.join(', ')}</span>
						</label>
					{/if}
				{/snippet}
				{#snippet itemPreview(example: KanjiManualExampleInput)}
					<p>
						<strong lang="ja">{example.word}</strong>
						({example.reading}) — {example.meaning_id}
					</p>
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
				<AlertCircle class="size-5 shrink-0" aria-hidden="true" />
				<span>{conflictError}</span>
			</div>
			<Button
				type="button"
				size="sm"
				variant="outline"
				onclick={handleReloadLatest}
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
			<AlertCircle class="size-5 shrink-0" aria-hidden="true" />
			<span>{formError}</span>
		</div>
	{/if}

	{#if savedNotice}
		<div
			class="flex items-center gap-2.5 rounded-xl border border-emerald-200 bg-emerald-50 p-4 text-sm text-emerald-900 dark:border-emerald-900 dark:bg-emerald-950/40 dark:text-emerald-200"
			role="status"
		>
			<CheckCircle2 class="size-5 shrink-0" aria-hidden="true" />
			<span>{savedNotice}</span>
		</div>
	{/if}

	<form onsubmit={handleSave} class="grid grid-cols-1 gap-6 lg:grid-cols-12">
		<div class="flex flex-col gap-6 lg:col-span-8">
			<!-- English Reference (Admin-only) -->
			<Card.Root
				class="border-amber-200/80 bg-amber-50/40 dark:border-amber-900/50 dark:bg-amber-950/20"
			>
				<Card.Content class="flex flex-col gap-1.5 py-4">
					<p
						class="text-xs font-semibold tracking-wider text-amber-800 uppercase dark:text-amber-300"
					>
						Referensi Arti Inggris (KANJIDIC2 — hanya tampil di admin)
					</p>
					<p class="text-sm font-medium text-foreground">
						{currentDetail.meanings_en.length > 0
							? currentDetail.meanings_en.join(', ')
							: 'Tidak ada referensi arti Inggris.'}
					</p>
				</Card.Content>
			</Card.Root>

			<!-- Core metadata -->
			<Card.Root>
				<Card.Header class="border-b pb-4">
					<Card.Title class="text-lg">Informasi Utama &amp; Publikasi</Card.Title>
				</Card.Header>
				<Card.Content class="flex flex-col gap-5 pt-5">
					<div class="grid grid-cols-1 gap-4 sm:grid-cols-3">
						<div class="space-y-1.5">
							<Label for="kanji-level">Level JLPT</Label>
							<ManagementSelect
								aria-label="Level JLPT"
								value={draft.level}
								options={[
									{ value: '', label: 'Belum ditentukan' },
									...KANJI_LEVELS.map((value) => ({ value, label: value }))
								]}
								class="h-10 w-full bg-background"
								onchange={(val: string) => (draft.level = val)}
							/>
							{#if fieldErrors.level}
								<p class="text-xs text-destructive">{fieldErrors.level}</p>
							{/if}
						</div>

						<div class="space-y-1.5">
							<Label for="kanji-order">Urutan (Order Index)</Label>
							<Input id="kanji-order" type="number" min={0} bind:value={draft.orderIndex} />
							{#if fieldErrors.order_index}
								<p class="text-xs text-destructive">{fieldErrors.order_index}</p>
							{/if}
						</div>

						<div class="space-y-1.5">
							<Label for="kanji-frequency">Frekuensi (opsional)</Label>
							<Input
								id="kanji-frequency"
								type="number"
								min={1}
								placeholder="mis. 223"
								bind:value={draft.frequencyText}
							/>
							{#if fieldErrors.frequency}
								<p class="text-xs text-destructive">{fieldErrors.frequency}</p>
							{/if}
						</div>
					</div>

					<div class="space-y-1.5">
						<Label for="kanji-meanings-id">Arti Bahasa Indonesia (pisahkan dengan koma)</Label>
						<Input
							id="kanji-meanings-id"
							placeholder="mis. air, cairan"
							bind:value={draft.meaningsIdText}
						/>
						{#if fieldErrors.meanings_id}
							<p class="text-xs text-destructive">{fieldErrors.meanings_id}</p>
						{/if}
					</div>

					<div class="grid grid-cols-1 gap-4 sm:grid-cols-2">
						<div class="space-y-1.5">
							<Label for="kanji-onyomi">Onyomi (pisahkan dengan koma)</Label>
							<Input id="kanji-onyomi" placeholder="mis. スイ" bind:value={draft.onyomiText} />
						</div>
						<div class="space-y-1.5">
							<Label for="kanji-kunyomi">Kunyomi (pisahkan dengan koma)</Label>
							<Input
								id="kanji-kunyomi"
								placeholder="mis. みず, みず-"
								bind:value={draft.kunyomiText}
							/>
						</div>
					</div>

					<div class="space-y-1.5">
						<ManagementAsyncSelect
							id="kanji-radical"
							label="Radikal Kangxi"
							placeholder="Cari radikal..."
							value={selectedRadical}
							search={searchRadicals}
							onValueChange={(option) => {
								pickedRadical = option;
								draft.radicalId = option?.value ?? '';
							}}
						/>
						{#if fieldErrors.radical_id}
							<p class="text-xs text-destructive">{fieldErrors.radical_id}</p>
						{/if}
					</div>

					<label class="flex cursor-pointer items-start gap-3 rounded-xl border bg-muted/30 p-3.5">
						<input
							type="checkbox"
							bind:checked={draft.isPublished}
							class="mt-0.5 size-4 rounded border-border accent-primary"
						/>
						<span class="space-y-0.5 text-sm">
							<span class="block font-semibold text-foreground">Publikasikan ke Siswa</span>
							<span class="block text-xs text-muted-foreground">
								Kanji hanya bisa dipublikasikan setelah arti bahasa Indonesia dan level JLPT terisi.
							</span>
						</span>
					</label>
				</Card.Content>
			</Card.Root>

			<!-- Manual Examples Editor -->
			<Card.Root>
				<Card.Header class="flex flex-row items-center justify-between gap-3 border-b pb-4">
					<div>
						<Card.Title class="text-lg">Contoh Kata Manual</Card.Title>
						<Card.Description>
							Ditampilkan sebagai pelengkap atau pengganti bila belum ada kecocokan otomatis di
							Kotoba.
						</Card.Description>
					</div>
					<Button
						type="button"
						variant="outline"
						size="sm"
						onclick={addManualExample}
						class="gap-1.5"
					>
						<Plus class="size-4" />
						Tambah Contoh
					</Button>
				</Card.Header>
				<Card.Content class="flex flex-col gap-4 pt-5">
					{#if draft.manualExamples.length === 0}
						<p class="py-4 text-center text-sm text-muted-foreground">
							Belum ada contoh kata manual. Klik “Tambah Contoh” untuk menambahkan.
						</p>
					{:else}
						{#each draft.manualExamples as example, index (index)}
							<div
								class="grid grid-cols-1 gap-3 rounded-xl border bg-muted/20 p-3.5 sm:grid-cols-12"
							>
								<div class="space-y-1 sm:col-span-3">
									<Label for={`ex-word-${index}`} class="text-xs">Kata (Kanji)</Label>
									<Input id={`ex-word-${index}`} placeholder="水曜日" bind:value={example.word} />
									{#if fieldErrors[`manual_examples.${index}.word`]}
										<p class="text-[11px] text-destructive">
											{fieldErrors[`manual_examples.${index}.word`]}
										</p>
									{/if}
								</div>
								<div class="space-y-1 sm:col-span-3">
									<Label for={`ex-reading-${index}`} class="text-xs">Bacaan (Kana)</Label>
									<Input
										id={`ex-reading-${index}`}
										placeholder="すいようび"
										bind:value={example.reading}
									/>
									{#if fieldErrors[`manual_examples.${index}.reading`]}
										<p class="text-[11px] text-destructive">
											{fieldErrors[`manual_examples.${index}.reading`]}
										</p>
									{/if}
								</div>
								<div class="space-y-1 sm:col-span-5">
									<Label for={`ex-meaning-${index}`} class="text-xs">Arti Indonesia</Label>
									<Input
										id={`ex-meaning-${index}`}
										placeholder="hari Rabu"
										bind:value={example.meaning_id}
									/>
									{#if fieldErrors[`manual_examples.${index}.meaning_id`]}
										<p class="text-[11px] text-destructive">
											{fieldErrors[`manual_examples.${index}.meaning_id`]}
										</p>
									{/if}
								</div>
								<div class="flex items-end justify-end sm:col-span-1">
									<Button
										type="button"
										variant="ghost"
										size="icon"
										onclick={() => removeManualExample(index)}
										aria-label={`Hapus contoh ${index + 1}`}
										class="text-destructive hover:bg-destructive/10"
									>
										<Trash2 class="size-4" />
									</Button>
								</div>
							</div>
						{/each}
					{/if}
				</Card.Content>
			</Card.Root>

			<div class="flex justify-end gap-3">
				<Button type="submit" disabled={saving} class="min-w-40 gap-2">
					{#if saving}
						<LoaderCircle class="size-4 animate-spin" />
						Menyimpan...
					{:else}
						<Save class="size-4" />
						Simpan Perubahan
					{/if}
				</Button>
			</div>
		</div>

		<!-- Right Column: Stroke Preview + Auto Kotoba Examples -->
		<aside class="flex flex-col gap-6 lg:col-span-4">
			<Card.Root>
				<Card.Header class="border-b pb-4">
					<Card.Title class="text-base">Pratinjau Goresan</Card.Title>
				</Card.Header>
				<Card.Content class="pt-5">
					<KanjiStrokeAnimator
						character={currentDetail.character}
						strokeData={currentDetail.stroke_data}
						compact
					/>
				</Card.Content>
			</Card.Root>

			<Card.Root>
				<Card.Header class="border-b pb-4">
					<Card.Title class="text-base">
						Contoh Otomatis Kotoba ({currentDetail.kotoba_examples.length})
					</Card.Title>
				</Card.Header>
				<Card.Content class="pt-4">
					{#if currentDetail.kotoba_examples.length > 0}
						<ul class="divide-y divide-border/50 text-sm">
							{#each currentDetail.kotoba_examples as ex (ex.vocabulary_id)}
								<li class="flex items-baseline justify-between gap-2 py-2 first:pt-0 last:pb-0">
									<span class="font-semibold" lang="ja">{ex.kanji}</span>
									<span class="text-xs text-muted-foreground">{ex.translation}</span>
								</li>
							{/each}
						</ul>
					{:else}
						<p class="text-xs text-muted-foreground">Belum ada kecocokan kosakata Kotoba aktif.</p>
					{/if}
				</Card.Content>
			</Card.Root>
		</aside>
	</form>
</div>
