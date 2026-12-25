<script lang="ts">
	import { goto, invalidate } from '$app/navigation';
	import { resolve } from '$app/paths';
	import type { Pathname } from '$app/types';
	import { SvelteURLSearchParams } from 'svelte/reactivity';
	import { toast } from 'svelte-sonner';
	import ManagementPageHeader from '$lib/components/management-page-header.svelte';
	import { Badge } from '$lib/components/ui/badge/index.js';
	import { Button } from '$lib/components/ui/button/index.js';
	import * as Card from '$lib/components/ui/card/index.js';
	import { Input } from '$lib/components/ui/input/index.js';
	import { Label } from '$lib/components/ui/label/index.js';
	import * as Select from '$lib/components/ui/select';
	import { Textarea } from '$lib/components/ui/textarea/index.js';
	import type { PaginationMeta } from '$lib/models/pagination.model';
	import {
	createJlptAdminStimulusGroupUseCase,
	deleteJlptAdminStimulusGroupUseCase,
	getJlptAdminStimulusGroupUseCase,
	listJlptAdminVoicesUseCase,
	renderJlptAdminStimulusGroupAudioUseCase,
	updateJlptAdminStimulusGroupUseCase,
	uploadJlptAdminMediaUseCase
} from '$dependencies/jlpt.dependency';
	import { createListeningVoiceSearch } from '$features/listening/presentation/models/listening-voice-search';
	import {
		JLPT_LEVELS,
		JLPT_MAX_IMAGE_BYTES,
		JLPT_SECTION_META,
		JLPT_SECTIONS,
		type JlptAdminStimulusGroup,
		type JlptLevel,
		type JlptScriptTurn,
		type JlptSection
	} from '../../domain/entities/jlpt.entity';
	import { sanitizeScriptTurns } from '../models/jlpt-admin.model';
	import JlptTtsScriptEditor from '../components/jlpt-tts-script-editor.svelte';
	import { ArrowLeft, SquarePen as Edit, Plus, Save, Trash as Trash2, Upload, Volume2, X } from '@lucide/svelte';

	interface Props {
		items: JlptAdminStimulusGroup[];
		meta: PaginationMeta;
		filters: {
			level: string;
			section: string;
			search: string;
		};
	}

	let { items, meta, filters }: Props = $props();
	const searchVoices = createListeningVoiceSearch(() => listJlptAdminVoicesUseCase.exec());
	const levelOptions = JLPT_LEVELS.map((value) => ({ value, label: value }));
	const sectionOptions = JLPT_SECTIONS.map((value) => ({
		value,
		label: JLPT_SECTION_META[value].label
	}));
	const allFilterValue = 'all';
	const levelFilterOptions = [{ value: allFilterValue, label: 'Semua Level' }, ...levelOptions];
	const sectionFilterOptions = [{ value: allFilterValue, label: 'Semua Bagian' }, ...sectionOptions];

	let filterLevel = $state('');
	let filterSection = $state('');
	let filterSearch = $state('');

	$effect(() => {
		filterLevel = filters.level;
		filterSection = filters.section;
		filterSearch = filters.search;
	});

	// Editor form state
	let editingId = $state<string | null>(null);
	let showForm = $state(false);
	let level = $state<JlptLevel>('N5');
	let section = $state<JlptSection>('dokkai');
	let title = $state('');
	let contentHtml = $state('');
	let imageMediaId = $state<string | null>(null);
	let imageUrl = $state('');
	let audioMediaId = $state<string | null>(null);
	let audioUrl = $state('');
	let audioScript = $state<JlptScriptTurn[]>([]);
	let saving = $state(false);
	let renderingAudio = $state(false);
	let uploadingImage = $state(false);

	function applyFilters(page = 1) {
		const params = new SvelteURLSearchParams();
		if (filterLevel) params.set('level', filterLevel);
		if (filterSection) params.set('section', filterSection);
		if (filterSearch.trim()) params.set('search', filterSearch.trim());
		if (page > 1) params.set('page', String(page));
		const qs = params.toString();
		goto(resolve(`/admin/jlpt/stimulus-groups${qs ? `?${qs}` : ''}` as Pathname), {
			keepFocus: true,
			noScroll: true
		});
	}

	function startNew() {
		editingId = null;
		level = 'N5';
		section = 'dokkai';
		title = '';
		contentHtml = '';
		imageMediaId = null;
		imageUrl = '';
		audioMediaId = null;
		audioUrl = '';
		audioScript = [];
		showForm = true;
	}

	function startEdit(group: JlptAdminStimulusGroup) {
		editingId = group.id;
		level = group.level;
		section = group.section;
		title = group.title;
		contentHtml = group.content_html ?? '';
		imageMediaId = group.image_media_id ?? null;
		imageUrl = group.image_url ?? '';
		audioMediaId = group.audio_media_id ?? null;
		audioUrl = group.audio_url ?? '';
		audioScript = Array.isArray(group.audio_script)
			? group.audio_script.map((t) => ({ ...t }))
			: [];
		showForm = true;
	}

	async function handleImageUpload(event: Event) {
		const input = event.currentTarget as HTMLInputElement;
		const file = input.files?.[0];
		if (!file) return;
		if (file.size > JLPT_MAX_IMAGE_BYTES) {
			toast.error('Ukuran gambar melebihi 2 MB.');
			input.value = '';
			return;
		}
		uploadingImage = true;
		try {
			const media = await uploadJlptAdminMediaUseCase.exec(file, 'image');
			imageMediaId = media.id;
			imageUrl = media.url;
			toast.success('Gambar stimulus berhasil diunggah.');
		} catch (cause) {
			toast.error(cause instanceof Error ? cause.message : 'Gagal mengunggah gambar.');
		} finally {
			uploadingImage = false;
			input.value = '';
		}
	}

	async function handleSave(event: Event) {
		event.preventDefault();
		if (!title.trim()) {
			toast.error('Judul grup stimulus wajib diisi.');
			return;
		}
		saving = true;
		try {
			const payload = {
				level,
				section,
				title: title.trim(),
				content_html: contentHtml.trim(),
				image_media_id: imageMediaId || null,
				audio_media_id: audioMediaId || null,
				audio_script: sanitizeScriptTurns(audioScript)
			};
			const saved = editingId
				? await updateJlptAdminStimulusGroupUseCase.exec(editingId, payload)
				: await createJlptAdminStimulusGroupUseCase.exec(payload);
			editingId = saved.id;
			audioMediaId = saved.audio_media_id ?? null;
			audioUrl = saved.audio_url ?? '';
			toast.success('Grup stimulus berhasil disimpan.');
			await invalidate('jlpt:admin-stimulus-groups');
		} catch (cause) {
			toast.error(cause instanceof Error ? cause.message : 'Gagal menyimpan grup stimulus.');
		} finally {
			saving = false;
		}
	}

	async function handleRenderAudio() {
		if (!editingId) {
			toast.error('Simpan grup stimulus terlebih dahulu sebelum merender audio TTS.');
			return;
		}
		renderingAudio = true;
		try {
			const res = await renderJlptAdminStimulusGroupAudioUseCase.exec(editingId);
			const refreshed = await getJlptAdminStimulusGroupUseCase.exec(editingId);
			audioUrl = refreshed.audio_url ?? res.audio_url ?? audioUrl;
			audioMediaId = refreshed.audio_media_id ?? audioMediaId;
			toast.success(
				`Audio stimulus selesai (${res.rendered_count} dirender, ${res.cached_count} dari cache).`
			);
			await invalidate('jlpt:admin-stimulus-groups');
		} catch (cause) {
			toast.error(cause instanceof Error ? cause.message : 'Gagal merender audio stimulus.');
		} finally {
			renderingAudio = false;
		}
	}

	async function handleDelete(group: JlptAdminStimulusGroup) {
		if (!confirm(`Hapus grup stimulus "${group.title}"?`)) return;
		try {
			await deleteJlptAdminStimulusGroupUseCase.exec(group.id);
			toast.success('Grup stimulus berhasil dihapus.');
			if (editingId === group.id) showForm = false;
			await invalidate('jlpt:admin-stimulus-groups');
		} catch (cause) {
			toast.error(cause instanceof Error ? cause.message : 'Gagal menghapus grup stimulus.');
		}
	}
</script>

<div class="space-y-6">
	<ManagementPageHeader
		title="Grup Stimulus JLPT"
		description="Bacaan panjang, infografis, atau audio bersama yang dipakai oleh beberapa soal JLPT."
	>
		{#snippet actions()}
			<Button variant="outline" href={resolve('/admin/jlpt/questions')}>
				<ArrowLeft class="mr-1.5 size-4" />
				Bank Soal
			</Button>
			<Button onclick={startNew}>
				<Plus class="mr-1.5 size-4" />
				Buat Grup Stimulus
			</Button>
		{/snippet}
	</ManagementPageHeader>

	{#if showForm}
		<Card.Root class="border-primary/40">
			<Card.Header class="flex flex-row items-center justify-between">
				<Card.Title>{editingId ? 'Edit Grup Stimulus' : 'Grup Stimulus Baru'}</Card.Title>
				<Button size="icon" variant="ghost" onclick={() => (showForm = false)}>
					<X class="size-4" />
				</Button>
			</Card.Header>
			<Card.Content>
				<form class="space-y-4" onsubmit={handleSave}>
					<div class="grid grid-cols-1 gap-4 sm:grid-cols-3">
						<div>
							<Label for="jlpt-stimulus-level">Level</Label>
							<Select.Root
								type="single"
								items={levelOptions}
								value={level}
								onValueChange={(value) => {
									const next = levelOptions.find((option) => option.value === value);
									if (next) level = next.value;
								}}
							>
								<Select.Trigger id="jlpt-stimulus-level" class="mt-1 h-9 w-full">
									<Select.Value />
								</Select.Trigger>
								<Select.Content>
									{#each levelOptions as option (option.value)}
										<Select.Item value={option.value} label={option.label} />
									{/each}
								</Select.Content>
							</Select.Root>
						</div>
						<div>
							<Label for="jlpt-stimulus-section">Bagian</Label>
							<Select.Root
								type="single"
								items={sectionOptions}
								value={section}
								onValueChange={(value) => {
									const next = sectionOptions.find((option) => option.value === value);
									if (next) section = next.value;
								}}
							>
								<Select.Trigger id="jlpt-stimulus-section" class="mt-1 h-9 w-full">
									<Select.Value />
								</Select.Trigger>
								<Select.Content>
									{#each sectionOptions as option (option.value)}
										<Select.Item value={option.value} label={option.label} />
									{/each}
								</Select.Content>
							</Select.Root>
						</div>
						<div>
							<Label>Judul Stimulus</Label>
							<Input
								bind:value={title}
								placeholder="Contoh: Pengumuman Perpustakaan"
								class="mt-1"
							/>
						</div>
					</div>

					<div>
						<Label>Konten Bacaan / HTML</Label>
						<Textarea
							bind:value={contentHtml}
							rows={6}
							placeholder="Tulis teks bacaan atau HTML untuk stimulus..."
							class="mt-1"
						/>
					</div>

					<div class="space-y-2">
						<Label>Gambar / Infografis (Opsional, maks 2 MB)</Label>
						<div class="flex flex-wrap items-center gap-3">
							<label class="inline-flex cursor-pointer items-center">
								<input
									type="file"
									accept="image/png,image/jpeg,image/webp"
									class="sr-only"
									disabled={uploadingImage}
									onchange={handleImageUpload}
								/>
								<span
									class="inline-flex h-9 items-center gap-1.5 rounded-md border border-input bg-background px-3 text-xs font-medium hover:bg-accent"
								>
									<Upload class="size-3.5" />
									{uploadingImage ? 'Mengunggah...' : 'Upload Gambar'}
								</span>
							</label>
							{#if imageUrl}
								<div class="inline-flex items-center gap-2 rounded-lg border border-border p-1.5">
									<img src={imageUrl} alt="Gambar stimulus" class="h-14 rounded object-contain" />
									<Button
										type="button"
										size="icon"
										variant="ghost"
										class="size-7 text-destructive"
										onclick={() => {
											imageMediaId = null;
											imageUrl = '';
										}}
									>
										<X class="size-4" />
									</Button>
								</div>
							{/if}
						</div>
					</div>

					{#if section === 'choukai'}
						<JlptTtsScriptEditor
							bind:turns={audioScript}
							{searchVoices}
							{audioMediaId}
							{audioUrl}
							canRender={Boolean(editingId)}
							rendering={renderingAudio}
							onRenderAudio={() => void handleRenderAudio()}
							onAudioUploaded={(id, url) => {
								audioMediaId = id;
								audioUrl = url;
								toast.success('MP3 stimulus berhasil diunggah.');
							}}
							onClearAudio={() => {
								audioMediaId = null;
								audioUrl = '';
							}}
						/>
					{/if}

					<div class="flex justify-end gap-2">
						<Button type="button" variant="outline" onclick={() => (showForm = false)}>
							Tutup
						</Button>
						<Button type="submit" disabled={saving}>
							<Save class="mr-1.5 size-4" />
							{saving ? 'Menyimpan...' : 'Simpan Stimulus'}
						</Button>
					</div>
				</form>
			</Card.Content>
		</Card.Root>
	{/if}

	<Card.Root>
		<Card.Content class="space-y-4 pt-6">
			<form
				class="grid grid-cols-1 gap-3 sm:grid-cols-3"
				onsubmit={(e) => {
					e.preventDefault();
					applyFilters(1);
				}}
			>
				<Input bind:value={filterSearch} placeholder="Cari judul stimulus..." />
				<Select.Root
					type="single"
					items={levelFilterOptions}
					value={filterLevel || allFilterValue}
					onValueChange={(value) => {
						filterLevel = value === allFilterValue ? '' : value;
						applyFilters(1);
					}}
				>
					<Select.Trigger aria-label="Filter level" class="h-9 w-full">
						<Select.Value />
					</Select.Trigger>
					<Select.Content>
						{#each levelFilterOptions as option (option.value)}
							<Select.Item value={option.value} label={option.label} />
						{/each}
					</Select.Content>
				</Select.Root>
				<Select.Root
					type="single"
					items={sectionFilterOptions}
					value={filterSection || allFilterValue}
					onValueChange={(value) => {
						filterSection = value === allFilterValue ? '' : value;
						applyFilters(1);
					}}
				>
					<Select.Trigger aria-label="Filter bagian" class="h-9 w-full">
						<Select.Value />
					</Select.Trigger>
					<Select.Content>
						{#each sectionFilterOptions as option (option.value)}
							<Select.Item value={option.value} label={option.label} />
						{/each}
					</Select.Content>
				</Select.Root>
			</form>

			{#if items.length === 0}
				<div
					class="rounded-xl border border-dashed border-border bg-muted/20 p-8 text-center text-sm text-muted-foreground"
				>
					Belum ada grup stimulus.
				</div>
			{:else}
				<div class="divide-y divide-border rounded-lg border border-border">
					{#each items as group (group.id)}
						<div class="flex flex-wrap items-center justify-between gap-3 p-4 hover:bg-muted/20">
							<div class="space-y-1">
								<div class="flex flex-wrap items-center gap-2">
									<Badge variant="outline">{group.level}</Badge>
									<Badge variant="secondary">
										{JLPT_SECTION_META[group.section]?.label ?? group.section}
									</Badge>
									<span class="font-semibold text-foreground">{group.title}</span>
									{#if group.audio_url}
										<Badge variant="outline" class="gap-1 text-[10px]">
											<Volume2 class="size-3" />
											Audio
										</Badge>
									{/if}
								</div>
								<p class="line-clamp-1 text-xs text-muted-foreground">
									{group.content_html
										? group.content_html.replace(/<[^>]+>/g, ' ')
										: 'Tanpa teks bacaan'}
								</p>
							</div>
							<div class="flex items-center gap-1">
								<Button size="sm" variant="ghost" onclick={() => startEdit(group)}>
									<Edit class="size-4" />
								</Button>
								<Button
									size="sm"
									variant="ghost"
									class="text-destructive hover:text-destructive"
									onclick={() => void handleDelete(group)}
								>
									<Trash2 class="size-4" />
								</Button>
							</div>
						</div>
					{/each}
				</div>
				<p class="text-xs text-muted-foreground">
					Menampilkan {items.length} dari {meta.total} grup stimulus.
				</p>
			{/if}
		</Card.Content>
	</Card.Root>
</div>
