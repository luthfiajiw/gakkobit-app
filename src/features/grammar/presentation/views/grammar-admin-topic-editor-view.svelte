<script lang="ts">
	import { goto, invalidateAll } from '$app/navigation';
	import { resolve } from '$app/paths';
	import { untrack } from 'svelte';
	import {
	createGrammarAdminTopicUseCase,
	updateGrammarAdminTopicUseCase
} from '$dependencies/grammar.dependency';
	import ManagementPageHeader from '$lib/components/management-page-header.svelte';
	import ManagementSelect from '$lib/components/management-select.svelte';
	import { Button } from '$lib/components/ui/button/index.js';
	import * as Card from '$lib/components/ui/card/index.js';
	import { Input } from '$lib/components/ui/input/index.js';
	import { Label } from '$lib/components/ui/label/index.js';
	import { Textarea } from '$lib/components/ui/textarea/index.js';
	import {
		GRAMMAR_LEVELS,
		GrammarApiError,
		type AdminGrammarTopic
	} from '../../domain/entities/grammar.entity';
	import {
		buildGrammarTopicPayload,
		createGrammarTopicDraft,
		type GrammarAdminTopicDraft
	} from '../models/grammar-admin-editor.model';
	import { CircleExclamationPoint as AlertCircle, ArrowLeft, CircleCheck as CheckCircle2, LoaderCircle, RefreshCw, Save } from '@lucide/svelte';

	interface Props {
		topic: AdminGrammarTopic | null;
		nextOrder: number;
	}

	let { topic: initialTopic, nextOrder }: Props = $props();

	let currentTopic = $state<AdminGrammarTopic | null>(untrack(() => initialTopic));
	let draft = $state<GrammarAdminTopicDraft>(
		createGrammarTopicDraft(
			untrack(() => initialTopic),
			untrack(() => nextOrder)
		)
	);
	let saving = $state(false);
	let conflictError = $state<string | null>(null);
	let formError = $state<string | null>(null);
	let fieldErrors = $state<Record<string, string>>({});
	let savedNotice = $state<string | null>(null);

	let lastKey = '';
	$effect(() => {
		const key = initialTopic ? `${initialTopic.id}:${initialTopic.version}` : 'new';
		if (key !== lastKey) {
			lastKey = key;
			currentTopic = initialTopic;
			draft = createGrammarTopicDraft(initialTopic, nextOrder);
		}
	});

	async function handleSave(event: SubmitEvent) {
		event.preventDefault();
		if (saving) return;
		saving = true;
		conflictError = null;
		formError = null;
		fieldErrors = {};
		savedNotice = null;

		try {
			const isUpdate = Boolean(currentTopic);
			const payload = buildGrammarTopicPayload(draft, isUpdate);
			if (currentTopic) {
				const updated = await updateGrammarAdminTopicUseCase.exec(currentTopic.id, payload);
				currentTopic = updated;
				lastKey = `${updated.id}:${updated.version}`;
				draft = createGrammarTopicDraft(updated, updated.order_index);
				savedNotice = `Bab “${updated.title}” berhasil disimpan (versi ${updated.version}).`;
			} else {
				const created = await createGrammarAdminTopicUseCase.exec(payload);
				await goto(resolve('/(protected)/admin/bunpou/topics/[id]', { id: created.id }));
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
				formError = cause instanceof Error ? cause.message : 'Gagal menyimpan bab tata bahasa.';
			}
		} finally {
			saving = false;
		}
	}
</script>

<div class="mx-auto flex max-w-3xl flex-col space-y-6">
	<div>
		<Button href={resolve('/(protected)/admin/bunpou')} variant="outline" size="sm" class="gap-1.5">
			<ArrowLeft class="size-4" />
			Kembali ke Daftar Bunpou
		</Button>
	</div>

	<ManagementPageHeader
		title={currentTopic ? `Edit Bab: ${currentTopic.title}` : 'Buat Bab Tata Bahasa'}
		description={currentTopic
			? `Versi ${currentTopic.version} · ${currentTopic.point_count} pola`
			: 'Kelompokkan pola kalimat ke dalam bab berdasarkan level JLPT.'}
	/>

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
				Muat Ulang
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

	<form onsubmit={handleSave}>
		<Card.Root>
			<Card.Content class="flex flex-col gap-5 pt-6">
				<div class="space-y-1.5">
					<Label for="topic-title">Judul Bab</Label>
					<Input id="topic-title" placeholder="mis. Izin & Larangan" bind:value={draft.title} />
					{#if fieldErrors.title}
						<p class="text-xs text-destructive">{fieldErrors.title}</p>
					{/if}
				</div>

				<div class="space-y-1.5">
					<Label for="topic-description">Deskripsi</Label>
					<Textarea
						id="topic-description"
						rows={3}
						placeholder="Ringkasan materi yang dibahas di bab ini..."
						bind:value={draft.description}
					/>
					{#if fieldErrors.description}
						<p class="text-xs text-destructive">{fieldErrors.description}</p>
					{/if}
				</div>

				<div class="grid grid-cols-1 gap-4 sm:grid-cols-2">
					<div class="space-y-1.5">
						<Label for="topic-level">Level JLPT</Label>
						<ManagementSelect
							aria-label="Level JLPT"
							value={draft.level}
							options={GRAMMAR_LEVELS.map((value) => ({ value, label: value }))}
							class="h-10 w-full bg-background"
							onchange={(val: string) => (draft.level = val)}
						/>
						{#if fieldErrors.level}
							<p class="text-xs text-destructive">{fieldErrors.level}</p>
						{/if}
					</div>

					<div class="space-y-1.5">
						<Label for="topic-order">Urutan</Label>
						<Input id="topic-order" type="number" min={1} bind:value={draft.orderIndex} />
						{#if fieldErrors.order_index}
							<p class="text-xs text-destructive">{fieldErrors.order_index}</p>
						{/if}
					</div>
				</div>

				<label class="flex cursor-pointer items-start gap-3 rounded-xl border bg-muted/30 p-3.5">
					<input
						type="checkbox"
						bind:checked={draft.isPublished}
						class="mt-0.5 size-4 rounded border-border accent-primary"
					/>
					<span class="space-y-0.5 text-sm">
						<span class="block font-semibold text-foreground">Publikasikan Bab ke Siswa</span>
						<span class="block text-xs text-muted-foreground">
							Siswa dapat melihat bab ini dan mendaftarkannya ke antrean SRS.
						</span>
					</span>
				</label>

				<div class="flex justify-end pt-2">
					<Button type="submit" disabled={saving} class="min-w-40 gap-2">
						{#if saving}
							<LoaderCircle class="size-4 animate-spin" />
							Menyimpan...
						{:else}
							<Save class="size-4" />
							{currentTopic ? 'Simpan Perubahan' : 'Buat Bab'}
						{/if}
					</Button>
				</div>
			</Card.Content>
		</Card.Root>
	</form>
</div>
