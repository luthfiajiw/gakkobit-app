<script lang="ts">
	import { goto, invalidateAll } from '$app/navigation';
	import { resolve } from '$app/paths';
	import { untrack } from 'svelte';
	import {
	generateListening,
	type ListeningGenerationRequest,
	type ListeningGenerationResult,
	createListeningAdminSetUseCase,
	getListeningAdminSetUseCase,
	listListeningAdminVoicesUseCase,
	renderListeningAdminSetAudioUseCase,
	updateListeningAdminSetUseCase,
	uploadListeningAdminMediaUseCase
} from '$dependencies/listening.dependency';
	import AIGenerationDialog from '$lib/components/ai-generation-dialog.svelte';
	import AISourceFile from '$lib/components/ai-source-file.svelte';
	import { contentKey } from '$lib/http/ai-generation';
	import { sanitizeHtml } from '$lib/utils/sanitize-html';
	import ContentHtmlEditor from '$lib/components/content-html-editor.svelte';
	import ManagementPageHeader from '$lib/components/management-page-header.svelte';
	import ManagementSelect from '$lib/components/management-select.svelte';
	import ListeningAdminVoiceSelect from '../components/listening-admin-voice-select.svelte';
	import { createListeningVoiceSearch } from '../models/listening-voice-search';
	import { Badge } from '$lib/components/ui/badge/index.js';
	import { Button } from '$lib/components/ui/button/index.js';
	import * as Card from '$lib/components/ui/card/index.js';
	import { Input } from '$lib/components/ui/input/index.js';
	import { Label } from '$lib/components/ui/label/index.js';
	import { Textarea } from '$lib/components/ui/textarea/index.js';
	import {
		getListeningItemTypeMeta,
		LISTENING_DEFAULT_VOICE,
		LISTENING_FALLBACK_VOICES,
		LISTENING_ITEM_TYPES,
		LISTENING_LEVELS,
		LISTENING_MAX_IMAGE_BYTES,
		ListeningApiError,
		type AdminListeningSetDetail,
		type ListeningItemInput,
		type ListeningItemType,
		type ListeningLevel,
		type ListeningQuestionPosition
	} from '../../domain/entities/listening.entity';
	import {
		buildListeningSetPayload,
		createEmptyListeningItem,
		createEmptyOption,
		createEmptyScriptTurn,
		isListeningServiceUnavailable,
		isListeningVersionConflict,
		listeningDetailToDraft,
		type ListeningSetEditorDraft
	} from '../models/listening-admin-editor.model';
	import {
		CircleExclamationPoint as AlertCircle,
		ArrowDown,
		ArrowLeft,
		ArrowUp,
		CircleCheck as CheckCircle2,
		ImagePlus,
		LoaderCircle as Loader2,
		Plus,
		RefreshCw,
		Save,
		Trash as Trash2,
		Volume2,
		WandSparkles as Wand2,
		X
	} from '@lucide/svelte';

	interface Props {
		detail: AdminListeningSetDetail | null;
		nextOrder: number;
	}

	let { detail: initialDetail, nextOrder }: Props = $props();

	const searchVoices = createListeningVoiceSearch(() => listListeningAdminVoicesUseCase.exec());
	const defaultVoice = LISTENING_DEFAULT_VOICE;

	let currentDetail = $state<AdminListeningSetDetail | null>(untrack(() => initialDetail));
	let draft = $state<ListeningSetEditorDraft>(
		listeningDetailToDraft(
			untrack(() => initialDetail),
			untrack(() => nextOrder),
			defaultVoice
		)
	);

	let saving = $state(false);
	let renderingAudio = $state(false);
	let uploadingKey = $state<string | null>(null);
	let conflictError = $state<string | null>(null);
	let serviceUnavailableError = $state<string | null>(null);
	let formError = $state<string | null>(null);
	let fieldErrors = $state<Record<string, string>>({});
	let noticeMessage = $state<string | null>(null);
	let aiTopic = $state('');
	let aiCount = $state(3);
	let aiTurns = $state(6);
	let aiVoices = $state<string[]>([defaultVoice, 'ja-JP-KeitaNeural']);
	let aiSource = $state('');
	let aiDraftNeedsSave = $state(false);

	function listeningRequest(): ListeningGenerationRequest {
		return {
			level: draft.level,
			item_type: draft.itemType,
			topic: aiTopic.trim() || draft.title.trim(),
			count: aiCount,
			turn_count: aiTurns,
			voices: [...aiVoices],
			source: aiSource.trim(),
			exclude: draft.items
				.map((item) => item.promptText.trim())
				.filter(Boolean)
				.slice(0, 100)
		};
	}

	function applyListening(
		result: ListeningGenerationResult,
		items: ListeningItemInput[],
		request: ListeningGenerationRequest
	) {
		const first = draft.items[0];
		const placeholder =
			draft.items.length === 1 &&
			!first.promptText.trim() &&
			!first.explanationHtml.trim() &&
			!first.situationImageMediaId &&
			!first.script.some((turn) => turn.text.trim() || turn.furiganaJson.trim()) &&
			!first.options.some(
				(option) => option.label.trim() || option.scriptText.trim() || option.imageMediaId
			);
		const blank =
			!currentDetail &&
			!draft.title.trim() &&
			!draft.description.trim() &&
			(placeholder || !draft.items.length);
		if (!blank && (request.level !== draft.level || request.item_type !== draft.itemType)) {
			throw new Error('Level atau tipe set berubah. Buat ulang latihan agar sesuai.');
		}
		const existing = new Set(draft.items.map((item) => contentKey(item.promptText)));
		const added = items
			.filter((item) => !existing.has(contentKey(item.prompt_text)))
			.map((item) => ({
				...createEmptyListeningItem(request.item_type, defaultVoice),
				promptText: item.prompt_text,
				questionPosition: item.question_position,
				correctIndex: item.correct_index,
				explanationHtml: item.explanation_html,
				script: item.script.map((turn) => ({
					...createEmptyScriptTurn(turn.voice, turn.speaker),
					text: turn.text,
					pauseMs: String(turn.pause_ms)
				})),
				options: item.options.map((option) => ({
					...createEmptyOption(option.voice ?? defaultVoice),
					label: option.label ?? '',
					scriptText: option.script_text ?? ''
				}))
			}));
		if (!added.length) throw new Error('Semua soal terpilih sudah ada di set.');
		if (blank) {
			draft.level = request.level;
			draft.itemType = request.item_type;
		}
		draft.title ||= result.title;
		draft.description ||= result.description;
		draft.items = [...(!currentDetail && placeholder ? [] : draft.items), ...added];
		draft.isPublished = false;
		aiDraftNeedsSave = true;
	}

	let lastSyncKey = '';
	$effect(() => {
		const key = initialDetail ? `${initialDetail.id}:${initialDetail.version}` : 'new';
		if (key !== lastSyncKey) {
			lastSyncKey = key;
			currentDetail = initialDetail;
			draft = listeningDetailToDraft(initialDetail, nextOrder, defaultVoice);
			conflictError = null;
			serviceUnavailableError = null;
		}
	});

	const isEditMode = $derived(Boolean(currentDetail?.id));

	const POSITION_OPTIONS: readonly { value: ListeningQuestionPosition; label: string }[] = [
		{ value: 'before', label: 'Sebelum audio (before)' },
		{ value: 'after', label: 'Setelah audio (after)' },
		{ value: 'both', label: 'Sebelum & setelah audio (both)' }
	];

	function addItem() {
		draft.items.push(createEmptyListeningItem(draft.itemType, defaultVoice));
	}

	function removeItem(idx: number) {
		draft.items.splice(idx, 1);
	}

	function moveItem(idx: number, direction: -1 | 1) {
		const target = idx + direction;
		if (target < 0 || target >= draft.items.length) return;
		const [moved] = draft.items.splice(idx, 1);
		draft.items.splice(target, 0, moved);
	}

	function addScriptTurn(itemIdx: number) {
		const item = draft.items[itemIdx];
		if (!item) return;
		const nextVoice =
			item.script.length % 2 === 1 && LISTENING_FALLBACK_VOICES[1]
				? LISTENING_FALLBACK_VOICES[1].name
				: defaultVoice;
		const nextSpeaker =
			item.script.length === 0 ? 'Narator' : `Pembicara ${item.script.length + 1}`;
		item.script.push(createEmptyScriptTurn(nextVoice, nextSpeaker));
	}

	function removeScriptTurn(itemIdx: number, turnIdx: number) {
		const item = draft.items[itemIdx];
		if (!item || item.script.length <= 1) return;
		item.script.splice(turnIdx, 1);
	}

	function addOption(itemIdx: number) {
		const item = draft.items[itemIdx];
		if (!item || item.options.length >= 6) return;
		item.options.push(createEmptyOption(defaultVoice));
	}

	function removeOption(itemIdx: number, optIdx: number) {
		const item = draft.items[itemIdx];
		if (!item || item.options.length <= 2) return;
		item.options.splice(optIdx, 1);
		if (item.correctIndex >= item.options.length) {
			item.correctIndex = Math.max(0, item.options.length - 1);
		}
	}

	async function handleUploadSituationImage(itemIdx: number, event: Event) {
		const input = event.currentTarget as HTMLInputElement;
		const file = input.files?.[0];
		input.value = '';
		if (!file) return;
		if (file.size > LISTENING_MAX_IMAGE_BYTES) {
			formError = 'Ukuran gambar maksimal 2 MiB (PNG, JPEG, atau WebP).';
			return;
		}
		const key = `situation:${itemIdx}`;
		uploadingKey = key;
		formError = null;
		serviceUnavailableError = null;
		try {
			const media = await uploadListeningAdminMediaUseCase.exec(file);
			const item = draft.items[itemIdx];
			if (item) {
				item.situationImageMediaId = media.id;
				item.situationImageUrl = media.url;
			}
			noticeMessage = 'Gambar situasi berhasil diunggah.';
		} catch (cause) {
			if (isListeningServiceUnavailable(cause)) {
				serviceUnavailableError =
					cause instanceof Error
						? cause.message
						: 'Layanan penyimpanan media belum dikonfigurasi pada server.';
			} else {
				formError = cause instanceof Error ? cause.message : 'Gagal mengunggah gambar situasi.';
			}
		} finally {
			uploadingKey = null;
		}
	}

	async function handleUploadOptionImage(itemIdx: number, optIdx: number, event: Event) {
		const input = event.currentTarget as HTMLInputElement;
		const file = input.files?.[0];
		input.value = '';
		if (!file) return;
		if (file.size > LISTENING_MAX_IMAGE_BYTES) {
			formError = 'Ukuran gambar opsi maksimal 2 MiB (PNG, JPEG, atau WebP).';
			return;
		}
		const key = `option:${itemIdx}:${optIdx}`;
		uploadingKey = key;
		formError = null;
		serviceUnavailableError = null;
		try {
			const media = await uploadListeningAdminMediaUseCase.exec(file);
			const opt = draft.items[itemIdx]?.options[optIdx];
			if (opt) {
				opt.imageMediaId = media.id;
				opt.imageUrl = media.url;
			}
			noticeMessage = `Gambar opsi ${optIdx + 1} berhasil diunggah.`;
		} catch (cause) {
			if (isListeningServiceUnavailable(cause)) {
				serviceUnavailableError =
					cause instanceof Error
						? cause.message
						: 'Layanan penyimpanan media belum dikonfigurasi pada server.';
			} else {
				formError = cause instanceof Error ? cause.message : 'Gagal mengunggah gambar opsi.';
			}
		} finally {
			uploadingKey = null;
		}
	}

	async function handleSave(event?: SubmitEvent) {
		event?.preventDefault();
		if (saving) return;

		formError = null;
		conflictError = null;
		serviceUnavailableError = null;
		noticeMessage = null;

		const { payload, fieldErrors: validationErrors } = buildListeningSetPayload(draft, isEditMode);
		fieldErrors = validationErrors;
		if (!payload) {
			formError = 'Periksa kembali kolom yang ditandai merah sebelum menyimpan.';
			return;
		}

		saving = true;
		try {
			if (currentDetail) {
				const updated = await updateListeningAdminSetUseCase.exec(currentDetail.id, payload);
				currentDetail = updated;
				lastSyncKey = `${updated.id}:${updated.version}`;
				draft = listeningDetailToDraft(updated, updated.order_index, defaultVoice);
				noticeMessage = `Set choukai berhasil disimpan (versi ${updated.version}).`;
			} else {
				const created = await createListeningAdminSetUseCase.exec(payload);
				currentDetail = created;
				lastSyncKey = `${created.id}:${created.version}`;
				draft = listeningDetailToDraft(created, created.order_index, defaultVoice);
				noticeMessage = 'Set choukai baru berhasil dibuat.';
				await goto(resolve('/(protected)/admin/choukai/[id]', { id: created.id }), {
					replaceState: true
				});
			}
			aiDraftNeedsSave = false;
		} catch (cause) {
			if (cause instanceof ListeningApiError) {
				if (cause.status === 401) {
					await goto(resolve('/signin'));
					return;
				}
				fieldErrors = cause.fieldErrors;
				if (isListeningVersionConflict(cause)) {
					conflictError =
						cause.message ||
						'Set choukai telah diubah oleh admin lain. Muat ulang data terbaru sebelum menyimpan ulang.';
				} else if (isListeningServiceUnavailable(cause)) {
					serviceUnavailableError =
						cause.message ||
						'Layanan Azure TTS atau penyimpanan media belum dikonfigurasi sehingga publikasi otomatis audio tidak dapat dijalankan. Anda dapat menyimpan sebagai Draft terlebih dahulu.';
				} else {
					formError = cause.message;
				}
			} else {
				formError = 'Gagal menyimpan set choukai. Silakan coba lagi.';
			}
		} finally {
			saving = false;
		}
	}

	async function handleRenderAudio() {
		if (!currentDetail || renderingAudio || aiDraftNeedsSave) return;
		renderingAudio = true;
		formError = null;
		serviceUnavailableError = null;
		noticeMessage = null;
		try {
			const result = await renderListeningAdminSetAudioUseCase.exec(currentDetail.id);
			currentDetail = result.set;
			lastSyncKey = `${result.set.id}:${result.set.version}`;
			draft = listeningDetailToDraft(result.set, result.set.order_index, defaultVoice);
			noticeMessage = `Render audio selesai: ${result.rendered_count} audio baru dirender, ${result.skipped_count} audio dilewati (sudah terbaru).`;
		} catch (cause) {
			if (cause instanceof ListeningApiError) {
				if (cause.status === 401) {
					await goto(resolve('/signin'));
					return;
				}
				if (isListeningServiceUnavailable(cause)) {
					serviceUnavailableError =
						cause.message ||
						'Layanan Azure TTS atau Supabase Storage belum dikonfigurasi pada server. Hubungi administrator infrastruktur untuk mengisi kredensial.';
				} else {
					formError = cause.message;
				}
			} else {
				formError = 'Gagal merender audio set choukai.';
			}
		} finally {
			renderingAudio = false;
		}
	}

	async function handleReloadLatest() {
		if (!currentDetail) return;
		conflictError = null;
		formError = null;
		await invalidateAll();
		try {
			const fresh = await getListeningAdminSetUseCase.exec(currentDetail.id);
			currentDetail = fresh;
			lastSyncKey = `${fresh.id}:${fresh.version}`;
			draft = listeningDetailToDraft(fresh, fresh.order_index, defaultVoice);
			aiDraftNeedsSave = false;
			noticeMessage = `Data terbaru dimuat ulang (versi ${fresh.version}).`;
		} catch (cause) {
			formError = cause instanceof Error ? cause.message : 'Gagal memuat ulang data terbaru.';
		}
	}
</script>

<div class="mx-auto flex max-w-5xl flex-col space-y-6 pb-12">
	<div class="flex flex-wrap items-center justify-between gap-3">
		<Button
			href={resolve('/(protected)/admin/choukai')}
			variant="ghost"
			size="sm"
			class="gap-1.5 px-2 text-muted-foreground"
		>
			<ArrowLeft class="size-4" aria-hidden="true" />
			Kembali ke Daftar Choukai
		</Button>
		<div class="flex flex-wrap items-center gap-2">
			{#if currentDetail}
				<Badge variant="outline" class="font-mono text-xs">v{currentDetail.version}</Badge>
				<Badge variant={currentDetail.is_published ? 'default' : 'secondary'}>
					{currentDetail.is_published ? 'Terpublikasi' : 'Draft'}
				</Badge>
				<Button
					type="button"
					variant="outline"
					size="sm"
					class="gap-1.5"
					disabled={renderingAudio || saving || aiDraftNeedsSave}
					data-render-audio-button
					onclick={() => void handleRenderAudio()}
				>
					{#if renderingAudio}
						<Loader2 class="size-4 animate-spin" aria-hidden="true" />
						<span>Merender Audio...</span>
					{:else}
						<Wand2 class="size-4" aria-hidden="true" />
						<span>Render Audio</span>
					{/if}
				</Button>
			{/if}
		</div>
	</div>

	<ManagementPageHeader
		title={currentDetail ? `Edit Set Choukai: ${currentDetail.title}` : 'Tambah Set Choukai'}
		description="Susun soal menyimak JLPT dengan naskah multi-pembicara Azure TTS, gambar situasi/opsi, dan pembahasan."
		class="items-start gap-3 sm:flex-nowrap"
	>
		{#snippet actions()}
			<AIGenerationDialog
				feature="listening"
				title="Buat latihan Choukai dengan AI"
				disabled={saving || renderingAudio || Boolean(uploadingKey)}
				makeRequest={listeningRequest}
				generate={generateListening}
				items={(result) => result.items}
				apply={applyListening}
				regenerate={async (request, _result, _item, all, signal) => {
					const { data } = await generateListening(
						{
							...request,
							count: 1,
							exclude: [...all.map((item) => item.prompt_text), ...request.exclude].slice(0, 100)
						},
						signal
					);
					return data.items[0];
				}}
			>
				{#snippet fields()}
					<p>
						{draft.level} · {getListeningItemTypeMeta(draft.itemType).indonesianLabel}. Ubah level
						dan tipe di editor bila perlu.
					</p>
					<label class="grid gap-1">
						Situasi <Input
							bind:value={aiTopic}
							required={!draft.title.trim()}
							maxlength={160}
							placeholder={draft.title || 'Memesan makanan'}
						/>
					</label>
					<div class="grid grid-cols-2 gap-3">
						<label class="grid gap-1">
							Jumlah soal <Input type="number" bind:value={aiCount} min={1} max={8} required />
						</label>
						<label class="grid gap-1">
							Giliran per soal <Input
								type="number"
								bind:value={aiTurns}
								min={1}
								max={16}
								required
							/>
						</label>
					</div>
					<fieldset class="grid grid-cols-2 gap-2">
						<legend>Suara pembicara (1–4)</legend>
						{#each LISTENING_FALLBACK_VOICES as voice (voice.name)}
							<label class="flex items-center gap-2">
								<input type="checkbox" value={voice.name} bind:group={aiVoices} />
								{voice.label}
							</label>
						{/each}
					</fieldset>
					<label class="grid gap-1">
						Materi sumber (opsional) <Textarea bind:value={aiSource} maxlength={8000} rows={3} />
					</label>
					<AISourceFile maxLength={8000} onImport={(value) => (aiSource = value)} />
				{/snippet}
				{#snippet preview(result: ListeningGenerationResult)}
					<p>
						<strong>{result.title}</strong>
						— {result.description}
					</p>
					<p>Simpan sebagai draf setelah ditinjau untuk mengaktifkan Render Audio.</p>
				{/snippet}
				{#snippet itemPreview(item: ListeningItemInput)}
					<p class="font-medium">{item.prompt_text}</p>
					{#each item.script as turn, index (index)}
						<p>
							<strong>{turn.speaker}:</strong>
							<span lang="ja">{turn.text}</span>
						</p>
					{/each}
					<ul class="list-disc pl-5">
						{#each item.options as option, index (index)}
							<li>
								{option.label || option.script_text}{index === item.correct_index
									? ' — kunci jawaban'
									: ''}
							</li>
						{/each}
					</ul>
					<!-- eslint-disable-next-line svelte/no-at-html-tags -->
					<div>{@html sanitizeHtml(item.explanation_html)}</div>
				{/snippet}
			</AIGenerationDialog>
		{/snippet}
	</ManagementPageHeader>

	{#if conflictError}
		<div
			class="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-amber-400 bg-amber-50 p-4 text-sm text-amber-900 dark:border-amber-800 dark:bg-amber-950/40 dark:text-amber-200"
			role="alert"
		>
			<div class="flex items-start gap-2.5">
				<AlertCircle class="mt-0.5 size-4 shrink-0" aria-hidden="true" />
				<span>{conflictError}</span>
			</div>
			<Button
				type="button"
				size="sm"
				variant="outline"
				class="gap-1.5"
				onclick={() => void handleReloadLatest()}
			>
				<RefreshCw class="size-3.5" aria-hidden="true" />
				Muat Ulang Data Terbaru
			</Button>
		</div>
	{/if}

	{#if serviceUnavailableError}
		<div
			class="flex items-start gap-2.5 rounded-xl border border-amber-400 bg-amber-50 p-4 text-sm text-amber-900 dark:border-amber-800 dark:bg-amber-950/40 dark:text-amber-200"
			role="alert"
			data-service-unavailable-alert
		>
			<AlertCircle class="mt-0.5 size-4 shrink-0" aria-hidden="true" />
			<div class="space-y-1">
				<p class="font-semibold">Layanan Audio / Media Belum Dikonfigurasi (503)</p>
				<p>{serviceUnavailableError}</p>
			</div>
		</div>
	{/if}

	{#if formError}
		<p class="rounded-lg border border-destructive p-4 text-sm text-destructive" role="alert">
			{formError}
		</p>
	{/if}

	{#if noticeMessage}
		<div
			class="flex items-center gap-2 rounded-xl border border-emerald-200 bg-emerald-50 p-3.5 text-sm text-emerald-900 dark:border-emerald-900 dark:bg-emerald-950/40 dark:text-emerald-200"
			role="status"
		>
			<CheckCircle2 class="size-4 shrink-0" aria-hidden="true" />
			<span>{noticeMessage}</span>
		</div>
	{/if}

	<form onsubmit={handleSave} class="space-y-6">
		<Card.Root>
			<Card.Header>
				<Card.Title>Informasi Set Choukai</Card.Title>
				<Card.Description>
					Simpan perubahan terlebih dahulu sebelum menekan <strong>Render Audio</strong>
					 agar naskah terbaru dirender ke MP3.
				</Card.Description>
			</Card.Header>
			<Card.Content class="grid gap-4 sm:grid-cols-2">
				<div class="space-y-1.5 sm:col-span-2">
					<Label for="listening-title">Judul Set *</Label>
					<Input
						id="listening-title"
						bind:value={draft.title}
						placeholder="Contoh: N5 Kadai Rikai — Set 1 (Di Stasiun & Toko)"
					/>
					{#if fieldErrors.title}
						<p class="text-xs text-destructive">{fieldErrors.title}</p>
					{/if}
				</div>

				<div class="space-y-1.5">
					<Label>Level JLPT *</Label>
					<ManagementSelect
						aria-label="Level JLPT"
						value={draft.level}
						options={LISTENING_LEVELS.map((lv) => ({ value: lv, label: lv }))}
						onchange={(val: string) => (draft.level = val as ListeningLevel)}
					/>
					{#if fieldErrors.level}
						<p class="text-xs text-destructive">{fieldErrors.level}</p>
					{/if}
				</div>

				<div class="space-y-1.5">
					<Label>Tipe Utama Choukai *</Label>
					<ManagementSelect
						aria-label="Tipe utama choukai"
						value={draft.itemType}
						options={LISTENING_ITEM_TYPES.map((t) => {
							const m = getListeningItemTypeMeta(t);
							return { value: t, label: `${m.japaneseLabel} · ${m.indonesianLabel}` };
						})}
						onchange={(val: string) => (draft.itemType = val as ListeningItemType)}
					/>
					{#if fieldErrors.item_type}
						<p class="text-xs text-destructive">{fieldErrors.item_type}</p>
					{/if}
				</div>

				<div class="space-y-1.5">
					<Label for="listening-order">Urutan *</Label>
					<Input id="listening-order" type="number" min={1} bind:value={draft.orderIndex} />
					{#if fieldErrors.order_index}
						<p class="text-xs text-destructive">{fieldErrors.order_index}</p>
					{/if}
				</div>

				<div class="flex items-end pb-1">
					<label
						class="flex cursor-pointer items-center gap-2.5 text-sm font-medium text-foreground"
					>
						<input
							type="checkbox"
							bind:checked={draft.isPublished}
							class="size-4 rounded border-border accent-primary"
						/>
						<span>Publikasikan set untuk siswa</span>
					</label>
				</div>

				<div class="space-y-1.5 sm:col-span-2">
					<Label for="listening-desc">Deskripsi</Label>
					<Textarea
						id="listening-desc"
						rows={2}
						bind:value={draft.description}
						placeholder="Ringkasan singkat materi atau konteks percakapan pada set ini (maks. 500 karakter)..."
					/>
					{#if fieldErrors.description}
						<p class="text-xs text-destructive">{fieldErrors.description}</p>
					{/if}
				</div>
			</Card.Content>
		</Card.Root>

		<div class="space-y-4">
			<div class="flex flex-wrap items-center justify-between gap-2">
				<div>
					<h2 class="text-lg font-bold text-foreground">Daftar Soal ({draft.items.length})</h2>
					<p class="text-xs text-muted-foreground">
						Setiap soal memiliki naskah multi-pembicara, 2–6 pilihan jawaban, dan pembahasan HTML.
					</p>
				</div>
				<Button type="button" variant="outline" size="sm" class="gap-1.5" onclick={addItem}>
					<Plus class="size-4" aria-hidden="true" />
					Tambah Soal
				</Button>
			</div>

			{#if fieldErrors.items}
				<p class="text-xs font-medium text-destructive">{fieldErrors.items}</p>
			{/if}

			{#each draft.items as item, itemIdx (item.localKey)}
				<Card.Root class="overflow-hidden border-border">
					<Card.Header class="border-b border-border/60 bg-muted/20">
						<div class="flex flex-wrap items-center justify-between gap-2">
							<div class="flex flex-wrap items-center gap-2">
								<Card.Title class="text-base">Soal #{itemIdx + 1}</Card.Title>
								{#if item.audioUrl}
									<Badge
										variant="outline"
										class="gap-1 border-emerald-200 bg-emerald-50 text-emerald-700 dark:border-emerald-900 dark:bg-emerald-950/40 dark:text-emerald-300"
									>
										<Volume2 class="size-3" aria-hidden="true" />
										Audio siap
									</Badge>
								{:else}
									<Badge variant="secondary" class="text-xs">Audio belum dirender</Badge>
								{/if}
							</div>

							<div class="flex items-center gap-1">
								<Button
									type="button"
									size="icon"
									variant="ghost"
									class="size-8"
									disabled={itemIdx === 0}
									aria-label={`Pindahkan soal ${itemIdx + 1} ke atas`}
									onclick={() => moveItem(itemIdx, -1)}
								>
									<ArrowUp class="size-4" aria-hidden="true" />
								</Button>
								<Button
									type="button"
									size="icon"
									variant="ghost"
									class="size-8"
									disabled={itemIdx === draft.items.length - 1}
									aria-label={`Pindahkan soal ${itemIdx + 1} ke bawah`}
									onclick={() => moveItem(itemIdx, 1)}
								>
									<ArrowDown class="size-4" aria-hidden="true" />
								</Button>
								<Button
									type="button"
									size="icon"
									variant="ghost"
									class="size-8 text-destructive hover:bg-destructive/10"
									aria-label={`Hapus soal ${itemIdx + 1}`}
									onclick={() => removeItem(itemIdx)}
								>
									<Trash2 class="size-4" aria-hidden="true" />
								</Button>
							</div>
						</div>
					</Card.Header>

					<Card.Content class="space-y-6 p-4 sm:p-6">
						{#if item.audioUrl}
							<div class="rounded-xl border border-border bg-muted/20 p-3">
								<p class="mb-1.5 text-xs font-semibold text-muted-foreground">
									Pratinjau Audio Soal #{itemIdx + 1}
								</p>
								<audio controls src={item.audioUrl} class="h-10 w-full"></audio>
							</div>
						{/if}

						<div class="grid gap-4 sm:grid-cols-2">
							<div class="space-y-1.5">
								<Label>Tipe Soal</Label>
								<ManagementSelect
									aria-label={`Tipe soal ${itemIdx + 1}`}
									value={item.itemType}
									options={LISTENING_ITEM_TYPES.map((t) => {
										const m = getListeningItemTypeMeta(t);
										return { value: t, label: `${m.japaneseLabel} · ${m.shortLabel}` };
									})}
									onchange={(val: string) => (item.itemType = val as ListeningItemType)}
								/>
							</div>

							<div class="space-y-1.5">
								<Label>Posisi Pertanyaan</Label>
								<ManagementSelect
									aria-label={`Posisi pertanyaan soal ${itemIdx + 1}`}
									value={item.questionPosition}
									options={POSITION_OPTIONS.map((p) => ({ value: p.value, label: p.label }))}
									onchange={(val: string) =>
										(item.questionPosition = val as ListeningQuestionPosition)}
								/>
							</div>

							<div class="space-y-1.5 sm:col-span-2">
								<Label for={`item-prompt-${itemIdx}`}>Pertanyaan Soal (Prompt) *</Label>
								<Input
									id={`item-prompt-${itemIdx}`}
									bind:value={item.promptText}
									placeholder="Contoh: 女の人はこのあと、まず何をしますか。"
								/>
								{#if fieldErrors[`items.${itemIdx}.prompt_text`]}
									<p class="text-xs text-destructive">
										{fieldErrors[`items.${itemIdx}.prompt_text`]}
									</p>
								{/if}
							</div>
						</div>

						<!-- Situation Image Upload -->
						<div class="space-y-2 rounded-xl border border-border/80 bg-muted/15 p-3.5">
							<div class="flex flex-wrap items-center justify-between gap-2">
								<div>
									<p class="text-sm font-semibold text-foreground">Gambar Situasi (Opsional)</p>
									<p class="text-xs text-muted-foreground">
										PNG/JPEG/WebP maks. 2 MiB — berguna untuk Hatsuwa (発話表現) atau ilustrasi
										situasi.
									</p>
								</div>
								<label
									class="inline-flex cursor-pointer items-center gap-1.5 rounded-md border border-input bg-background px-3 py-1.5 text-xs font-medium hover:bg-accent"
								>
									{#if uploadingKey === `situation:${itemIdx}`}
										<Loader2 class="size-3.5 animate-spin" aria-hidden="true" />
										<span>Mengunggah...</span>
									{:else}
										<ImagePlus class="size-3.5" aria-hidden="true" />
										<span>Unggah Gambar</span>
									{/if}
									<input
										type="file"
										accept="image/png,image/jpeg,image/webp"
										class="sr-only"
										disabled={Boolean(uploadingKey)}
										onchange={(e) => void handleUploadSituationImage(itemIdx, e)}
									/>
								</label>
							</div>
							{#if item.situationImageUrl || item.situationImageMediaId}
								<div class="flex flex-wrap items-center gap-3 pt-1">
									{#if item.situationImageUrl}
										<img
											src={item.situationImageUrl}
											alt={`Gambar situasi soal ${itemIdx + 1}`}
											class="h-20 w-auto rounded-lg border border-border object-contain"
										/>
									{/if}
									<div class="flex items-center gap-2">
										<span class="font-mono text-xs text-muted-foreground">
											{item.situationImageMediaId}
										</span>
										<Button
											type="button"
											size="sm"
											variant="ghost"
											class="h-7 gap-1 text-xs text-destructive"
											onclick={() => {
												item.situationImageMediaId = '';
												item.situationImageUrl = '';
											}}
										>
											<X class="size-3" aria-hidden="true" />
											Hapus
										</Button>
									</div>
								</div>
							{/if}
						</div>

						<!-- Multi-speaker script turns -->
						<div class="space-y-3">
							<div class="flex flex-wrap items-center justify-between gap-2">
								<div>
									<h3 class="text-sm font-semibold text-foreground">
										Naskah Dialog Multi-Pembicara (Script) *
									</h3>
									<p class="text-xs text-muted-foreground">
										Pilih suara Azure TTS Jepang per giliran bicara dan jeda (`pause_ms` 0–5000 ms).
									</p>
								</div>
								<Button
									type="button"
									size="sm"
									variant="outline"
									class="h-8 gap-1 text-xs"
									onclick={() => addScriptTurn(itemIdx)}
								>
									<Plus class="size-3.5" aria-hidden="true" />
									Tambah Giliran
								</Button>
							</div>

							{#if fieldErrors[`items.${itemIdx}.script`]}
								<p class="text-xs text-destructive">{fieldErrors[`items.${itemIdx}.script`]}</p>
							{/if}

							<div class="space-y-3">
								{#each item.script as turn, turnIdx (turn.localKey)}
									<div class="space-y-3 rounded-xl border border-border bg-card p-3.5">
										<div class="flex items-center justify-between gap-2">
											<span class="text-xs font-semibold text-muted-foreground">
												Giliran #{turnIdx + 1}
											</span>
											{#if item.script.length > 1}
												<Button
													type="button"
													size="icon"
													variant="ghost"
													class="size-7 text-destructive"
													aria-label={`Hapus giliran ${turnIdx + 1}`}
													onclick={() => removeScriptTurn(itemIdx, turnIdx)}
												>
													<Trash2 class="size-3.5" aria-hidden="true" />
												</Button>
											{/if}
										</div>

										<div class="grid gap-3 sm:grid-cols-3">
											<div class="space-y-1">
												<Label for={`turn-speaker-${itemIdx}-${turnIdx}`} class="text-xs">
													Pembicara
												</Label>
												<Input
													id={`turn-speaker-${itemIdx}-${turnIdx}`}
													bind:value={turn.speaker}
													placeholder="Narator / 女の人 / 男の人"
													class="h-9 text-sm"
												/>
											</div>

											<div class="space-y-1">
												<ListeningAdminVoiceSelect
													id={`turn-voice-${itemIdx}-${turnIdx}`}
													label="Suara Azure TTS *"
													value={turn.voice}
													onValueChange={(voice) => (turn.voice = voice)}
													search={searchVoices}
												/>
												{#if fieldErrors[`items.${itemIdx}.script.${turnIdx}.voice`]}
													<p class="text-xs text-destructive">
														{fieldErrors[`items.${itemIdx}.script.${turnIdx}.voice`]}
													</p>
												{/if}
											</div>

											<div class="space-y-1">
												<Label for={`turn-pause-${itemIdx}-${turnIdx}`} class="text-xs">
													Jeda (ms, 0–5000)
												</Label>
												<Input
													id={`turn-pause-${itemIdx}-${turnIdx}`}
													type="number"
													min={0}
													max={5000}
													step={100}
													bind:value={turn.pauseMs}
													class="h-9 text-sm"
												/>
												{#if fieldErrors[`items.${itemIdx}.script.${turnIdx}.pause_ms`]}
													<p class="text-xs text-destructive">
														{fieldErrors[`items.${itemIdx}.script.${turnIdx}.pause_ms`]}
													</p>
												{/if}
											</div>
										</div>

										<div class="space-y-1">
											<Label for={`turn-text-${itemIdx}-${turnIdx}`} class="text-xs">
												Teks Bahasa Jepang *
											</Label>
											<Textarea
												id={`turn-text-${itemIdx}-${turnIdx}`}
												rows={2}
												bind:value={turn.text}
												placeholder="すみません、この近くに郵便局はありますか。"
												class="text-sm"
											/>
											{#if fieldErrors[`items.${itemIdx}.script.${turnIdx}.text`]}
												<p class="text-xs text-destructive">
													{fieldErrors[`items.${itemIdx}.script.${turnIdx}.text`]}
												</p>
											{/if}
										</div>

										<details class="text-xs">
											<summary
												class="cursor-pointer font-medium text-muted-foreground hover:text-foreground"
											>
												Furigana JSON (Opsional)
											</summary>
											<div class="mt-2 space-y-1">
												<Textarea
													rows={2}
													bind:value={turn.furiganaJson}
													placeholder={'[{"text":"郵便局","reading":"ゆうびんきょく"},{"text":"はありますか。"}]'}
													class="font-mono text-xs"
												/>
												{#if fieldErrors[`items.${itemIdx}.script.${turnIdx}.furigana`]}
													<p class="text-xs text-destructive">
														{fieldErrors[`items.${itemIdx}.script.${turnIdx}.furigana`]}
													</p>
												{/if}
											</div>
										</details>
									</div>
								{/each}
							</div>
						</div>

						<!-- Options Editor -->
						<div class="space-y-3">
							<div class="flex flex-wrap items-center justify-between gap-2">
								<div>
									<h3 class="text-sm font-semibold text-foreground">
										Pilihan Jawaban ({item.options.length} opsi) *
									</h3>
									<p class="text-xs text-muted-foreground">
										Pilih 1 jawaban benar. Setiap opsi wajib memiliki teks label, gambar, atau
										naskah audio opsi (khusus Sokuji).
									</p>
								</div>
								<Button
									type="button"
									size="sm"
									variant="outline"
									class="h-8 gap-1 text-xs"
									disabled={item.options.length >= 6}
									onclick={() => addOption(itemIdx)}
								>
									<Plus class="size-3.5" aria-hidden="true" />
									Tambah Opsi
								</Button>
							</div>

							{#if fieldErrors[`items.${itemIdx}.options`]}
								<p class="text-xs text-destructive">{fieldErrors[`items.${itemIdx}.options`]}</p>
							{/if}
							{#if fieldErrors[`items.${itemIdx}.correct_index`]}
								<p class="text-xs text-destructive">
									{fieldErrors[`items.${itemIdx}.correct_index`]}
								</p>
							{/if}

							<div class="space-y-3">
								{#each item.options as opt, optIdx (opt.localKey)}
									<div
										class={`space-y-3 rounded-xl border p-3.5 ${
											item.correctIndex === optIdx
												? 'border-emerald-500 bg-emerald-50/40 dark:bg-emerald-950/20'
												: 'border-border bg-card'
										}`}
									>
										<div class="flex flex-wrap items-center justify-between gap-2">
											<label class="flex cursor-pointer items-center gap-2 text-xs font-semibold">
												<input
													type="radio"
													name={`correct-item-${item.localKey}`}
													checked={item.correctIndex === optIdx}
													onchange={() => (item.correctIndex = optIdx)}
													class="accent-emerald-600"
												/>
												<span>Opsi {optIdx + 1}</span>
												{#if item.correctIndex === optIdx}
													<Badge class="bg-emerald-600 text-[10px] text-white">Jawaban Benar</Badge>
												{/if}
											</label>

											<div class="flex items-center gap-2">
												<label
													class="inline-flex cursor-pointer items-center gap-1 rounded border border-input bg-background px-2 py-1 text-xs hover:bg-accent"
												>
													{#if uploadingKey === `option:${itemIdx}:${optIdx}`}
														<Loader2 class="size-3 animate-spin" aria-hidden="true" />
														<span>Mengunggah...</span>
													{:else}
														<ImagePlus class="size-3" aria-hidden="true" />
														<span>Gambar Opsi</span>
													{/if}
													<input
														type="file"
														accept="image/png,image/jpeg,image/webp"
														class="sr-only"
														disabled={Boolean(uploadingKey)}
														onchange={(e) => void handleUploadOptionImage(itemIdx, optIdx, e)}
													/>
												</label>
												{#if item.options.length > 2}
													<Button
														type="button"
														size="icon"
														variant="ghost"
														class="size-7 text-destructive"
														aria-label={`Hapus opsi ${optIdx + 1}`}
														onclick={() => removeOption(itemIdx, optIdx)}
													>
														<Trash2 class="size-3.5" aria-hidden="true" />
													</Button>
												{/if}
											</div>
										</div>

										<div class="grid gap-3 sm:grid-cols-2">
											<div class="space-y-1 sm:col-span-2">
												<Label for={`opt-label-${itemIdx}-${optIdx}`} class="text-xs">
													Label Teks Opsi
												</Label>
												<Input
													id={`opt-label-${itemIdx}-${optIdx}`}
													bind:value={opt.label}
													placeholder="Teks pilihan jawaban (opsional jika menggunakan gambar/audio)"
													class="h-9 text-sm"
												/>
												{#if fieldErrors[`items.${itemIdx}.options.${optIdx}.label`]}
													<p class="text-xs text-destructive">
														{fieldErrors[`items.${itemIdx}.options.${optIdx}.label`]}
													</p>
												{/if}
											</div>

											<div class="space-y-1">
												<Label for={`opt-script-${itemIdx}-${optIdx}`} class="text-xs">
													Naskah Audio Opsi (Sokuji)
												</Label>
												<Input
													id={`opt-script-${itemIdx}-${optIdx}`}
													bind:value={opt.scriptText}
													placeholder="Teks yang akan dibacakan TTS untuk opsi ini"
													class="h-9 text-sm"
												/>
											</div>

											<div class="space-y-1">
												<ListeningAdminVoiceSelect
													id={`opt-voice-${itemIdx}-${optIdx}`}
													label="Suara Audio Opsi"
													value={opt.voice}
													onValueChange={(voice) => (opt.voice = voice)}
													search={searchVoices}
												/>
											</div>
										</div>

										{#if opt.imageUrl || opt.imageMediaId}
											<div class="flex flex-wrap items-center gap-3">
												{#if opt.imageUrl}
													<img
														src={opt.imageUrl}
														alt={`Gambar opsi ${optIdx + 1}`}
														class="h-16 w-auto rounded border border-border object-contain"
													/>
												{/if}
												<Button
													type="button"
													size="sm"
													variant="ghost"
													class="h-7 gap-1 text-xs text-destructive"
													onclick={() => {
														opt.imageMediaId = '';
														opt.imageUrl = '';
													}}
												>
													<X class="size-3" aria-hidden="true" />
													Hapus Gambar
												</Button>
											</div>
										{/if}

										{#if opt.audioUrl}
											<div class="pt-1">
												<audio controls src={opt.audioUrl} class="h-8 w-full"></audio>
											</div>
										{/if}
									</div>
								{/each}
							</div>
						</div>

						<!-- Explanation HTML -->
						<ContentHtmlEditor
							id={`listening-explanation-${itemIdx}`}
							label={`Pembahasan Soal #${itemIdx + 1} (HTML)`}
							bind:value={item.explanationHtml}
							heightClass="h-44"
						/>
					</Card.Content>
				</Card.Root>
			{/each}
		</div>

		<div
			class="sticky bottom-4 z-10 flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-border bg-card/95 p-4 shadow-lg backdrop-blur"
		>
			<p class="text-xs text-muted-foreground">
				{currentDetail
					? `Mengedit versi ${currentDetail.version}. ID soal yang ada dipertahankan saat menyimpan.`
					: 'Set baru akan dibuat. Render audio tersedia setelah draft tersimpan.'}
			</p>
			<div class="flex items-center gap-2">
				<Button href={resolve('/(protected)/admin/choukai')} variant="outline" disabled={saving}>
					Batal
				</Button>
				<Button type="submit" class="gap-1.5" disabled={saving}>
					{#if saving}
						<Loader2 class="size-4 animate-spin" aria-hidden="true" />
						<span>Menyimpan...</span>
					{:else}
						<Save class="size-4" aria-hidden="true" />
						<span>{currentDetail ? 'Simpan Perubahan' : 'Buat Set Choukai'}</span>
					{/if}
				</Button>
			</div>
		</div>
	</form>
</div>
