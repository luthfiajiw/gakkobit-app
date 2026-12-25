<script lang="ts">
	import { goto, invalidateAll } from '$app/navigation';
	import { resolve } from '$app/paths';
	import { untrack } from 'svelte';
	import {
	createReadingAdminUseCase,
	previewReadingAdminUseCase,
	updateReadingAdminUseCase
} from '$dependencies/reading.dependency';
	import ManagementPageHeader from '$lib/components/management-page-header.svelte';
	import ManagementSelect from '$lib/components/management-select.svelte';
	import { Badge } from '$lib/components/ui/badge/index.js';
	import { Button } from '$lib/components/ui/button/index.js';
	import * as Card from '$lib/components/ui/card/index.js';
	import { Input } from '$lib/components/ui/input/index.js';
	import { Label } from '$lib/components/ui/label/index.js';
	import { Textarea } from '$lib/components/ui/textarea/index.js';
	import { cn } from '$lib/utils.js';
	import ReadingAIGenerator from '../components/reading-ai-generator.svelte';
	import type { ReadingGenerationRequest, ReadingGenerationResult } from '../../domain/entities/reading-ai.entity';
	import {
		READING_LEVELS,
		ReadingApiError,
		type AdminReadingDetail,
		type ReadingAnnotation,
		type ReadingToken
	} from '../../domain/entities/reading.entity';
	import {
		alignTranslationsToParagraphs,
		buildReadingPayload,
		createReadingAdminDraft,
		emptyReadingQuestionDraft,
		removeTokenOverride,
		upsertTokenOverride,
		type ReadingAdminEditorDraft
	} from '../models/reading-admin-editor.model';
	import {
		CircleExclamationPoint as AlertCircle,
		ArrowLeft,
		CircleCheck as CheckCircle2,
		LoaderCircle,
		Plus,
		RefreshCw,
		Save,
		Sparkles,
		Trash as Trash2
	} from '@lucide/svelte';

	interface Props {
		detail: AdminReadingDetail | null;
		nextOrder: number;
	}

	let { detail: initialDetail, nextOrder }: Props = $props();

	let currentDetail = $state<AdminReadingDetail | null>(untrack(() => initialDetail));
	let draft = $state<ReadingAdminEditorDraft>(
		createReadingAdminDraft(
			untrack(() => initialDetail),
			untrack(() => nextOrder)
		)
	);
	let previewAnnotation = $state<ReadingAnnotation | null>(
		untrack(() => initialDetail?.annotation ?? null)
	);
	let editingToken = $state<{
		paragraph: number;
		sentence: number;
		token: number;
		surface: string;
		reading: string;
		glossId: string;
	} | null>(null);

	let previewing = $state(false);
	let saving = $state(false);
	let conflictError = $state<string | null>(null);
	let formError = $state<string | null>(null);
	let fieldErrors = $state<Record<string, string>>({});
	let savedNotice = $state<string | null>(null);

	let lastKey = '';
	$effect(() => {
		const key = initialDetail ? `${initialDetail.id}:${initialDetail.version}` : 'new';
		if (key !== lastKey) {
			lastKey = key;
			currentDetail = initialDetail;
			draft = createReadingAdminDraft(initialDetail, nextOrder);
			previewAnnotation = initialDetail?.annotation ?? null;
			editingToken = null;
		}
	});

	function hasOverride(pIdx: number, sIdx: number, tIdx: number): boolean {
		return draft.tokenOverrides.some(
			(ov) => ov.paragraph === pIdx && ov.sentence === sIdx && ov.token === tIdx
		);
	}

	function selectTokenForOverride(pIdx: number, sIdx: number, tIdx: number, token: ReadingToken) {
		const existing = draft.tokenOverrides.find(
			(ov) => ov.paragraph === pIdx && ov.sentence === sIdx && ov.token === tIdx
		);
		editingToken = {
			paragraph: pIdx,
			sentence: sIdx,
			token: tIdx,
			surface: token.surface,
			reading: existing?.reading ?? token.reading ?? '',
			glossId: existing?.gloss_id ?? token.gloss_id ?? ''
		};
	}

	async function runPreview(customOverrides?: typeof draft.tokenOverrides) {
		if (!draft.bodyRaw.trim() || previewing) return;
		const body = draft.bodyRaw.trim();
		const target = draft;
		previewing = true;
		formError = null;
		fieldErrors = {};
		try {
			const result = await previewReadingAdminUseCase.exec({
				body_raw: body,
				token_overrides: customOverrides ?? draft.tokenOverrides
			});
			if (draft !== target || draft.bodyRaw.trim() !== body) return;
			previewAnnotation = result.annotation;
			draft.translations = alignTranslationsToParagraphs(draft.translations, result.paragraph_count);
		} catch (cause) {
			if (cause instanceof ReadingApiError) {
				if (cause.status === 401) {
					await goto(resolve('/signin'));
					return;
				}
				formError = cause.message;
				fieldErrors = cause.fieldErrors;
			} else {
				formError = 'Gagal menjalankan tokenisasi pratinjau.';
			}
		} finally {
			previewing = false;
		}
	}

	async function applyTokenOverride() {
		if (!editingToken) return;
		const nextOverrides = upsertTokenOverride(
			draft.tokenOverrides,
			{
				paragraph: editingToken.paragraph,
				sentence: editingToken.sentence,
				token: editingToken.token
			},
			{
				reading: editingToken.reading,
				gloss_id: editingToken.glossId
			}
		);
		draft.tokenOverrides = nextOverrides;
		draft.overridesModified = true;
		editingToken = null;
		await runPreview(nextOverrides);
	}

	async function resetSingleTokenOverride() {
		if (!editingToken) return;
		const nextOverrides = removeTokenOverride(draft.tokenOverrides, {
			paragraph: editingToken.paragraph,
			sentence: editingToken.sentence,
			token: editingToken.token
		});
		draft.tokenOverrides = nextOverrides;
		draft.overridesModified = true;
		editingToken = null;
		await runPreview(nextOverrides);
	}

	async function clearAllOverrides() {
		draft.tokenOverrides = [];
		draft.overridesModified = true;
		editingToken = null;
		if (draft.bodyRaw.trim()) {
			await runPreview([]);
		}
	}

	function addQuestion() {
		draft.questions = [...draft.questions, emptyReadingQuestionDraft()];
	}

	function applyGeneratedReading(result: ReadingGenerationResult, request: ReadingGenerationRequest) {
		const questions = result.questions.map((question) => ({
			promptText: question.prompt_text,
			options: question.options.map((option) => option.label),
			correctIndex: question.correct_index,
			explanation: question.explanation
		}));
		if (request.mode === 'questions') {
			draft.questions = [...draft.questions, ...questions];
		} else {
			const hasContent = draft.bodyRaw.trim() || draft.title.trim() ||
				draft.questions.length || draft.translations.some((text) => text.trim());
			if (hasContent && !window.confirm('Ganti judul, bacaan, terjemahan, dan daftar soal di editor dengan hasil AI?')) return false;
			if (draft.bodyRaw.trim() !== result.body_raw) {
				draft.tokenOverrides = [];
				draft.overridesModified = true;
			}
			draft.level = request.level;
			draft.title = result.title;
			draft.bodyRaw = result.body_raw;
			draft.translations = result.translations;
			draft.questions = questions;
			previewAnnotation = null;
			editingToken = null;
			void runPreview();
		}
	}

	function removeQuestion(index: number) {
		draft.questions = draft.questions.filter((_, idx) => idx !== index);
	}

	function addQuestionOption(qIdx: number) {
		const q = draft.questions[qIdx];
		if (!q || q.options.length >= 6) return;
		q.options = [...q.options, ''];
	}

	function removeQuestionOption(qIdx: number, optIdx: number) {
		const q = draft.questions[qIdx];
		if (!q || q.options.length <= 2) return;
		q.options = q.options.filter((_, idx) => idx !== optIdx);
		if (q.correctIndex >= q.options.length) {
			q.correctIndex = q.options.length - 1;
		}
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
			const isUpdate = Boolean(currentDetail);
			const payload = buildReadingPayload(draft, isUpdate);
			if (currentDetail) {
				const updated = await updateReadingAdminUseCase.exec(currentDetail.id, payload);
				currentDetail = updated;
				lastKey = `${updated.id}:${updated.version}`;
				draft = createReadingAdminDraft(updated, updated.order_index);
				previewAnnotation = updated.annotation;
				savedNotice = `Bacaan “${updated.title}” berhasil disimpan (versi ${updated.version}).`;
			} else {
				const created = await createReadingAdminUseCase.exec(payload);
				await goto(resolve('/(protected)/admin/dokkai/[id]', { id: created.id }));
			}
		} catch (cause) {
			if (cause instanceof ReadingApiError) {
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
				formError = cause instanceof Error ? cause.message : 'Gagal menyimpan bacaan dokkai.';
			}
		} finally {
			saving = false;
		}
	}
</script>

<div class="flex flex-col space-y-6">
	<div>
		<Button href={resolve('/(protected)/admin/dokkai')} variant="outline" size="sm" class="gap-1.5">
			<ArrowLeft class="size-4" />
			Kembali ke Daftar Dokkai
		</Button>
	</div>

	<ManagementPageHeader
		title={currentDetail ? `Edit Bacaan: ${currentDetail.title}` : 'Buat Bacaan Dokkai'}
		description={currentDetail
			? `Versi ${currentDetail.version} · ${currentDetail.char_count} karakter · ${currentDetail.paragraph_count} paragraf`
			: 'Masukkan teks Jepang, jalankan tokenisasi otomatis Kagome, koreksi bacaan/arti per token bila perlu, dan susun soal pemahaman.'}
		class="items-start gap-3 sm:flex-nowrap"
	>
		{#snippet actions()}
			<ReadingAIGenerator
				title={draft.title}
				currentLevel={draft.level}
				body={draft.bodyRaw}
				questions={draft.questions.map((question) => question.promptText)}
				disabled={saving || previewing}
				apply={applyGeneratedReading}
			/>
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
			<Button type="button" size="sm" variant="outline" onclick={() => void invalidateAll()} class="gap-1.5">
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
		<!-- Core Metadata & Raw Text -->
		<Card.Root>
			<Card.Header class="border-b pb-4">
				<Card.Title class="text-lg">Informasi &amp; Teks Bacaan</Card.Title>
			</Card.Header>
			<Card.Content class="flex flex-col gap-5 pt-5">
				<div class="grid grid-cols-1 gap-4 sm:grid-cols-12">
					<div class="space-y-1.5 sm:col-span-7">
						<Label for="reading-title">Judul Bacaan</Label>
						<Input id="reading-title" placeholder="mis. Kehidupan Sehari-hari di Tokyo" bind:value={draft.title} />
						{#if fieldErrors.title}
							<p class="text-xs text-destructive">{fieldErrors.title}</p>
						{/if}
					</div>

					<div class="space-y-1.5 sm:col-span-3">
						<Label for="reading-level">Level JLPT</Label>
						<ManagementSelect
							aria-label="Level JLPT"
							value={draft.level}
							options={READING_LEVELS.map((value) => ({ value, label: value }))}
							class="h-10 w-full bg-background"
							onchange={(val: string) => (draft.level = val)}
						/>
						{#if fieldErrors.level}
							<p class="text-xs text-destructive">{fieldErrors.level}</p>
						{/if}
					</div>

					<div class="space-y-1.5 sm:col-span-2">
						<Label for="reading-order">Urutan</Label>
						<Input id="reading-order" type="number" min={1} bind:value={draft.orderIndex} />
						{#if fieldErrors.order_index}
							<p class="text-xs text-destructive">{fieldErrors.order_index}</p>
						{/if}
					</div>
				</div>

				<div class="space-y-2">
					<div class="flex flex-wrap items-center justify-between gap-2">
						<Label for="reading-body-raw">Teks Jepang (pisahkan paragraf dengan baris kosong)</Label>
						<Button
							type="button"
							variant="secondary"
							size="sm"
							disabled={previewing || !draft.bodyRaw.trim()}
							onclick={() => void runPreview()}
							class="gap-1.5"
						>
							{#if previewing}
								<LoaderCircle class="size-4 animate-spin" />
								Menokenisasi...
							{:else}
								<Sparkles class="size-4" />
								Tokenisasi &amp; Pratinjau
							{/if}
						</Button>
					</div>
					<Textarea
						id="reading-body-raw"
						rows={8}
						placeholder="日本語を勉強します。&#10;&#10;毎日楽しいです。"
						bind:value={draft.bodyRaw}
						lang="ja"
					/>
					{#if fieldErrors.body_raw}
						<p class="text-xs text-destructive">{fieldErrors.body_raw}</p>
					{/if}
				</div>

				<label class="flex cursor-pointer items-start gap-3 rounded-xl border bg-muted/30 p-3.5">
					<input
						type="checkbox"
						bind:checked={draft.isPublished}
						class="mt-0.5 size-4 rounded border-border accent-primary"
					/>
					<span class="space-y-0.5 text-sm">
						<span class="block font-semibold text-foreground">Publikasikan Bacaan ke Siswa</span>
						<span class="block text-xs text-muted-foreground">
							Teks akan ditokenisasi otomatis di server dan tersedia di halaman Dokkai siswa.
						</span>
					</span>
				</label>
			</Card.Content>
		</Card.Root>

		<!-- Interactive Token Override Inspector -->
		{#if previewAnnotation && previewAnnotation.paragraphs.length > 0}
			<Card.Root>
				<Card.Header class="flex flex-row flex-wrap items-center justify-between gap-3 border-b pb-4">
					<div>
						<Card.Title class="text-lg">
							Pratinjau Anotasi &amp; Koreksi Token ({draft.tokenOverrides.length} koreksi)
						</Card.Title>
						<Card.Description>
							Klik token di bawah untuk mengoreksi bacaan (furigana) atau arti bahasa Indonesia.
						</Card.Description>
					</div>
					{#if draft.tokenOverrides.length > 0}
						<Button type="button" variant="outline" size="sm" onclick={() => void clearAllOverrides()}>
							Reset Semua Koreksi
						</Button>
					{/if}
				</Card.Header>
				<Card.Content class="flex flex-col gap-5 pt-5">
					{#if editingToken}
						<div class="flex flex-col gap-3 rounded-xl border border-primary/40 bg-primary/5 p-4">
							<div class="flex items-center justify-between gap-2">
								<p class="text-sm font-semibold">
									Koreksi Token: <span class="text-lg font-bold" lang="ja">{editingToken.surface}</span>
									<span class="ml-1 text-xs font-normal text-muted-foreground">
										(P{editingToken.paragraph + 1} · K{editingToken.sentence + 1} · T{editingToken.token + 1})
									</span>
								</p>
								<Button type="button" variant="ghost" size="sm" onclick={() => (editingToken = null)}>
									Batal
								</Button>
							</div>
							<div class="grid grid-cols-1 gap-3 sm:grid-cols-2">
								<div class="space-y-1">
									<Label for="ov-reading" class="text-xs">Bacaan Hiragana (kosongkan jika tanpa furigana)</Label>
									<Input id="ov-reading" bind:value={editingToken.reading} placeholder="にほんご" lang="ja" />
								</div>
								<div class="space-y-1">
									<Label for="ov-gloss" class="text-xs">Arti Indonesia (gloss_id)</Label>
									<Input id="ov-gloss" bind:value={editingToken.glossId} placeholder="bahasa Jepang" />
								</div>
							</div>
							<div class="flex flex-wrap justify-end gap-2">
								{#if hasOverride(editingToken.paragraph, editingToken.sentence, editingToken.token)}
									<Button type="button" variant="outline" size="sm" onclick={() => void resetSingleTokenOverride()}>
										Hapus Koreksi Token Ini
									</Button>
								{/if}
								<Button type="button" size="sm" onclick={() => void applyTokenOverride()}>
									Terapkan Koreksi
								</Button>
							</div>
						</div>
					{/if}

					<div class="space-y-4">
						{#each previewAnnotation.paragraphs as paragraph, pIdx (paragraph.index)}
							<div class="rounded-xl border bg-muted/20 p-4">
								<p class="mb-2 text-xs font-semibold text-muted-foreground">Paragraf {pIdx + 1}</p>
								<div class="flex flex-wrap gap-1.5" lang="ja">
									{#each paragraph.sentences as sentence, sIdx (sIdx)}
										{#each sentence.tokens as token, tIdx (tIdx)}
											{@const overridden = hasOverride(pIdx, sIdx, tIdx)}
											<button
												type="button"
												onclick={() => selectTokenForOverride(pIdx, sIdx, tIdx, token)}
												title={`${token.surface}${token.reading ? ` (${token.reading})` : ''} — ${token.gloss_id || 'tanpa arti'}`}
												class={cn(
													'inline-flex flex-col items-center rounded-md border px-2 py-1 text-sm transition hover:border-primary',
													overridden
														? 'border-amber-400 bg-amber-50 text-amber-950 dark:bg-amber-950/40 dark:text-amber-100'
														: token.gloss_id
															? 'border-border bg-card text-foreground'
															: 'border-dashed border-border/70 bg-background text-muted-foreground'
												)}
											>
												{#if token.reading}
													<span class="text-[10px] leading-none text-muted-foreground">{token.reading}</span>
												{/if}
												<span class="font-medium">{token.surface}</span>
											</button>
										{/each}
									{/each}
								</div>
							</div>
						{/each}
					</div>
				</Card.Content>
			</Card.Root>
		{/if}

		<!-- Paragraph Translations -->
		<Card.Root>
			<Card.Header class="flex flex-row items-center justify-between gap-2 border-b pb-4">
				<div>
					<Card.Title class="text-lg">Terjemahan Per Paragraf</Card.Title>
					<Card.Description>
						Urutan terjemahan sejajar dengan paragraf pada teks bacaan di atas.
					</Card.Description>
				</div>
				<Button
					type="button"
					variant="outline"
					size="sm"
					onclick={() => (draft.translations = [...draft.translations, ''])}
					class="gap-1"
				>
					<Plus class="size-3.5" />
					Tambah Paragraf
				</Button>
			</Card.Header>
			<Card.Content class="flex flex-col gap-3 pt-5">
				{#each draft.translations, idx (idx)}
					<div class="flex items-start gap-2">
						<div class="flex-1 space-y-1">
							<Label for={`trans-${idx}`} class="text-xs">Terjemahan Paragraf {idx + 1}</Label>
							<Textarea
								id={`trans-${idx}`}
								rows={2}
								placeholder={`Terjemahan bahasa Indonesia untuk paragraf ${idx + 1}...`}
								bind:value={draft.translations[idx]}
							/>
						</div>
						<Button
							type="button"
							variant="ghost"
							size="icon"
							class="mt-6 text-destructive hover:bg-destructive/10"
							aria-label={`Hapus terjemahan paragraf ${idx + 1}`}
							onclick={() => (draft.translations = draft.translations.filter((_, i) => i !== idx))}
						>
							<Trash2 class="size-4" />
						</Button>
					</div>
				{/each}
			</Card.Content>
		</Card.Root>

		<!-- Comprehension Questions Editor -->
		<Card.Root>
			<Card.Header class="flex flex-row items-center justify-between gap-3 border-b pb-4">
				<div>
					<Card.Title class="text-lg">Soal Pemahaman ({draft.questions.length})</Card.Title>
					<Card.Description>
						Tambahkan 2–5 soal pilihan ganda untuk menguji pemahaman bacaan siswa.
					</Card.Description>
				</div>
				<Button type="button" variant="outline" size="sm" onclick={addQuestion} class="gap-1.5">
					<Plus class="size-4" />
					Tambah Soal
				</Button>
			</Card.Header>
			<Card.Content class="flex flex-col gap-5 pt-5">
				{#if draft.questions.length === 0}
					<p class="py-4 text-center text-sm text-muted-foreground">
						Belum ada soal pemahaman. Klik “Tambah Soal” untuk menambahkan.
					</p>
				{:else}
					{#each draft.questions as question, qIdx (qIdx)}
						<div class="flex flex-col gap-3 rounded-xl border bg-muted/20 p-4">
							<div class="flex items-center justify-between">
								<Badge variant="outline" class="text-xs font-semibold">Soal #{qIdx + 1}</Badge>
								<Button
									type="button"
									variant="ghost"
									size="sm"
									onclick={() => removeQuestion(qIdx)}
									class="h-7 gap-1 text-xs text-destructive hover:bg-destructive/10"
								>
									<Trash2 class="size-3.5" />
									Hapus Soal
								</Button>
							</div>

							<div class="space-y-1">
								<Label for={`q-prompt-${qIdx}`} class="text-xs">Pertanyaan</Label>
								<Input
									id={`q-prompt-${qIdx}`}
									placeholder="Apa topik utama bacaan di atas?"
									bind:value={question.promptText}
								/>
								{#if fieldErrors[`questions.${qIdx}.prompt_text`]}
									<p class="text-[11px] text-destructive">
										{fieldErrors[`questions.${qIdx}.prompt_text`]}
									</p>
								{/if}
							</div>

							<div class="space-y-2">
								<div class="flex items-center justify-between">
									<Label class="text-xs">Pilihan Jawaban (pilih satu jawaban benar)</Label>
									{#if question.options.length < 6}
										<Button
											type="button"
											variant="outline"
											size="sm"
											class="h-7 gap-1 text-xs"
											onclick={() => addQuestionOption(qIdx)}
										>
											<Plus class="size-3" />
											Tambah Pilihan
										</Button>
									{/if}
								</div>
								{#each question.options, optIdx (optIdx)}
									<div class="flex items-center gap-2">
										<input
											type="radio"
											name={`q-correct-${qIdx}`}
											checked={question.correctIndex === optIdx}
											onchange={() => (question.correctIndex = optIdx)}
											aria-label={`Tandai pilihan ${optIdx + 1} sebagai jawaban benar`}
											class="size-4 accent-primary"
										/>
										<Input
											placeholder={`Pilihan ${String.fromCharCode(65 + optIdx)}`}
											bind:value={question.options[optIdx]}
										/>
										{#if question.options.length > 2}
											<Button
												type="button"
												variant="ghost"
												size="icon"
												class="size-8 text-destructive hover:bg-destructive/10"
												aria-label={`Hapus pilihan ${optIdx + 1}`}
												onclick={() => removeQuestionOption(qIdx, optIdx)}
											>
												<Trash2 class="size-3.5" />
											</Button>
										{/if}
									</div>
								{/each}
								{#if fieldErrors[`questions.${qIdx}.options`]}
									<p class="text-[11px] text-destructive">
										{fieldErrors[`questions.${qIdx}.options`]}
									</p>
								{/if}
							</div>

							<div class="space-y-1">
								<Label for={`q-exp-${qIdx}`} class="text-xs">Pembahasan (opsional)</Label>
								<Input
									id={`q-exp-${qIdx}`}
									placeholder="Penjelasan singkat mengapa jawaban tersebut benar..."
									bind:value={question.explanation}
								/>
							</div>
						</div>
					{/each}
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
					{currentDetail ? 'Simpan Perubahan' : 'Buat Bacaan'}
				{/if}
			</Button>
		</div>
	</form>
</div>
