<script lang="ts">
	import { Button } from '$lib/components/ui/button/index.js';
	import { Input } from '$lib/components/ui/input/index.js';
	import { Label } from '$lib/components/ui/label/index.js';
	import { Textarea } from '$lib/components/ui/textarea/index.js';
	import {
	uploadJlptAdminMediaUseCase
} from '$dependencies/jlpt.dependency';
	import ListeningAdminVoiceSelect from '$features/listening/presentation/components/listening-admin-voice-select.svelte';
	import type { AsyncSelectOption } from '$lib/components/management-async-select.svelte';
	import {
		JLPT_DEFAULT_VOICE,
		JLPT_MAX_AUDIO_BYTES,
		type JlptScriptTurn
	} from '../../domain/entities/jlpt.entity';
	import { createDefaultScriptTurn } from '../models/jlpt-admin.model';
	import { Plus, Sparkles, Trash as Trash2, Upload, Volume2 } from '@lucide/svelte';

	interface Props {
		turns: JlptScriptTurn[];
		searchVoices: (query: string) => Promise<AsyncSelectOption[]>;
		audioMediaId?: string | null;
		audioUrl?: string;
		canRender?: boolean;
		rendering?: boolean;
		onRenderAudio?: () => void;
		onAudioUploaded?: (mediaId: string, url: string) => void;
		onClearAudio?: () => void;
		title?: string;
	}

	let {
		turns = $bindable([]),
		searchVoices,
		audioMediaId = null,
		audioUrl = '',
		canRender = false,
		rendering = false,
		onRenderAudio,
		onAudioUploaded,
		onClearAudio,
		title = 'Audio & Skrip TTS (Choukai)'
	}: Props = $props();

	let uploading = $state(false);
	let uploadError = $state('');
	const id = $props.id();

	function addTurn() {
		turns = [...turns, createDefaultScriptTurn(JLPT_DEFAULT_VOICE)];
	}

	function removeTurn(index: number) {
		turns = turns.filter((_, idx) => idx !== index);
	}

	async function handleFileChange(event: Event) {
		const input = event.currentTarget as HTMLInputElement;
		const file = input.files?.[0];
		if (!file) return;
		uploadError = '';
		if (file.size > JLPT_MAX_AUDIO_BYTES) {
			uploadError = 'Ukuran berkas MP3 melebihi batas 10 MB.';
			input.value = '';
			return;
		}
		uploading = true;
		try {
			const media = await uploadJlptAdminMediaUseCase.exec(file, 'audio');
			onAudioUploaded?.(media.id, media.url);
		} catch (cause) {
			uploadError = cause instanceof Error ? cause.message : 'Gagal mengunggah berkas MP3.';
		} finally {
			uploading = false;
			input.value = '';
		}
	}
</script>

<div class="space-y-4 rounded-xl border border-border bg-muted/20 p-4">
	<div class="flex flex-wrap items-center justify-between gap-2">
		<div class="flex items-center gap-2">
			<Volume2 class="size-4 text-primary-ink" aria-hidden="true" />
			<h3 class="text-sm font-semibold text-foreground">{title}</h3>
		</div>

		<div class="flex flex-wrap items-center gap-2">
			<label class="inline-flex cursor-pointer items-center">
				<input
					type="file"
					accept="audio/mpeg,.mp3"
					class="sr-only"
					disabled={uploading}
					onchange={handleFileChange}
				/>
				<span
					class="inline-flex h-8 items-center gap-1.5 rounded-md border border-input bg-background px-3 text-xs font-medium text-foreground shadow-xs hover:bg-accent"
				>
					<Upload class="size-3.5" aria-hidden="true" />
					{uploading ? 'Mengunggah...' : 'Upload MP3 Manual'}
				</span>
			</label>

			{#if onRenderAudio}
				<Button
					type="button"
					size="sm"
					variant="secondary"
					class="h-8 gap-1.5 text-xs"
					disabled={!canRender || rendering || turns.length === 0}
					onclick={onRenderAudio}
				>
					<Sparkles class="size-3.5" aria-hidden="true" />
					{rendering ? 'Merender TTS...' : 'Render Audio Azure TTS'}
				</Button>
			{/if}
		</div>
	</div>

	{#if uploadError}
		<p class="text-xs text-destructive" role="alert">{uploadError}</p>
	{/if}

	{#if audioUrl}
		<div class="flex flex-wrap items-center gap-3 rounded-lg border border-border bg-card p-3">
			<audio controls src={audioUrl} class="h-9 flex-1"></audio>
			{#if onClearAudio && audioMediaId}
				<Button
					type="button"
					size="sm"
					variant="ghost"
					class="text-xs text-destructive hover:text-destructive"
					onclick={onClearAudio}
				>
					<Trash2 class="mr-1 size-3.5" aria-hidden="true" />
					Hapus Audio
				</Button>
			{/if}
		</div>
	{:else}
		<p class="text-xs text-muted-foreground">
			Belum ada audio terpasang. Tulis skrip percakapan di bawah lalu simpan & klik
			<strong>Render Audio Azure TTS</strong>
			, atau unggah berkas MP3 secara manual.
		</p>
	{/if}

	<div class="space-y-3">
		<div class="flex items-center justify-between">
			<span class="text-xs font-medium text-muted-foreground">
				Skrip Dialog Azure TTS ({turns.length} giliran)
			</span>
			<Button type="button" size="sm" variant="outline" class="h-7 gap-1 text-xs" onclick={addTurn}>
				<Plus class="size-3.5" aria-hidden="true" />
				Tambah Giliran
			</Button>
		</div>

		{#if turns.length === 0}
			<div
				class="rounded-lg border border-dashed border-border bg-background/60 p-4 text-center text-xs text-muted-foreground"
			>
				Belum ada giliran dialog. Klik "Tambah Giliran" untuk membuat skrip TTS.
			</div>
		{:else}
			<div class="space-y-2.5">
				{#each turns as turn, idx (idx)}
					<div class="space-y-2 rounded-lg border border-border bg-card p-3">
						<div class="grid grid-cols-1 gap-2 sm:grid-cols-12">
							<div class="sm:col-span-3">
								<Label class="text-[11px] text-muted-foreground">Pembicara</Label>
								<Input
									bind:value={turn.speaker}
									placeholder="男の人 / 女の人"
									class="mt-1 h-8 text-xs"
								/>
							</div>
							<div class="sm:col-span-5">
								<ListeningAdminVoiceSelect
									id={`${id}-voice-${idx}`}
									label="Suara Azure"
									value={turn.voice}
									onValueChange={(voice) => (turn.voice = voice)}
									search={searchVoices}
								/>
							</div>
							<div class="sm:col-span-3">
								<Label class="text-[11px] text-muted-foreground">Jeda (ms)</Label>
								<Input
									type="number"
									min={0}
									max={5000}
									step={100}
									bind:value={turn.pause_ms}
									class="mt-1 h-8 text-xs"
								/>
							</div>
							<div class="flex items-end justify-end sm:col-span-1">
								<Button
									type="button"
									size="icon"
									variant="ghost"
									class="size-8 text-destructive hover:text-destructive"
									aria-label="Hapus giliran"
									onclick={() => removeTurn(idx)}
								>
									<Trash2 class="size-3.5" aria-hidden="true" />
								</Button>
							</div>
						</div>
						<div>
							<Label class="text-[11px] text-muted-foreground">Teks Bahasa Jepang</Label>
							<Textarea
								bind:value={turn.text}
								rows={2}
								placeholder="例：すみません、駅はどこですか。"
								class="mt-1 text-sm"
							/>
						</div>
					</div>
				{/each}
			</div>
		{/if}
	</div>
</div>
