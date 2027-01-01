<script lang="ts">
	import { goto } from '$app/navigation';
	import { resolve } from '$app/paths';
	import { onDestroy, untrack } from 'svelte';
	import { ArrowLeft } from '@lucide/svelte';
	import { manageQuestionAdminContentUseCase } from '$dependencies/question.dependency';
	import { HttpError } from '$lib/http/http-error';
	import StatusBadge from '$lib/components/content-status-badge.svelte';
	import ManagementSelect from '$lib/components/management-select.svelte';
	import ManagementAsyncSelect, {
		type AsyncSelectOption
	} from '$lib/components/management-async-select.svelte';
	import { Button } from '$lib/components/ui/button';
	import * as Card from '$lib/components/ui/card';
	import { Checkbox } from '$lib/components/ui/checkbox';
	import * as Dialog from '$lib/components/ui/dialog';
	import { Input } from '$lib/components/ui/input';
	import type { QuestionAdminEditorData } from '$features/question/domain/entities/question-admin.entity';
	import { questionAdminContentPayload } from '$features/question/domain/question-admin-content-policy';
	import {
		initialQuestionAdminContent,
		searchQuestionSetParents,
		type QuestionAdminContentFormItem
	} from '../models/question-admin-content-form.model';
	import QuestionAIGenerator from './question-ai-generator.svelte';
	import QuestionSetQuestionsEditor from './question-set-questions-editor.svelte';

	let {
		data,
		parent,
		parentId,
		parentTitle,
		onBack,
		onSaved,
		onMoved,
		aiJobId,
		reloading
	}: {
		data: QuestionAdminEditorData;
		parent: 'lesson' | 'module';
		parentId: string;
		parentTitle: string;
		onBack: () => void;
		onSaved: (id: string, action: 'save' | 'publish') => Promise<void>;
		onMoved: (destination: string) => void;
		aiJobId?: string;
		reloading: boolean;
	} = $props();

	const skillOptions = [
		{ value: 'reading', label: 'Reading' },
		{ value: 'writing', label: 'Writing' }
	];
	const kind = $derived(parent === 'lesson' ? 'practice' : 'final_exam');
	const kindLabel = $derived(parent === 'lesson' ? 'Latihan lesson' : 'Ujian module');
	const isNew = $derived(data.id === 'new');
	const published = $derived(Boolean(data.record?.is_published));
	const legacyPlacement = $derived.by(() => {
		if (!data.draft) return null;
		const draftKind = data.draft.kind ?? data.record?.kind;
		const parentKey = draftKind === 'final_exam' ? 'module_id' : 'lesson_id';
		const target = data.draft[parentKey] ?? data.record?.[parentKey];
		if (draftKind === kind && target === parentId) return null;
		return {
			title: data.targetTitle ?? String(target ?? 'Tidak diketahui'),
			kind: draftKind === 'final_exam' ? 'Ujian module' : 'Latihan lesson'
		};
	});

	const initial = untrack(() => {
		const item = initialQuestionAdminContent(data);
		item.kind = kind;
		item.lesson_id = parent === 'lesson' ? parentId : null;
		item.module_id = parent === 'module' ? parentId : '';
		if (published && typeof data.record?.skill === 'string') item.skill = data.record.skill;
		return item;
	});
	const saved = questionAdminContentPayload(initial);
	let item = $state<QuestionAdminContentFormItem>(initial);
	let previewJobId = $state(untrack(() => aiJobId));
	const payload = $derived(questionAdminContentPayload(item));
	const dirty = $derived(payload !== saved);

	let pendingAction = $state<'save' | 'publish' | 'move' | null>(null);
	let error = $state('');
	let moveError = $state('');
	let moveOpen = $state(false);
	let destination = $state.raw<AsyncSelectOption | null>(null);
	const locked = $derived(pendingAction !== null || reloading);
	const canMove = $derived(
		!isNew &&
			!published &&
			!data.record?.archived_at &&
			!data.record?.is_historical &&
			!data.record?.has_attempts &&
			!dirty
	);
	let active = true;
	onDestroy(() => (active = false));

	function changeSkill(next: string) {
		if (next === item.skill) return;
		if (
			item.questions.length &&
			!window.confirm('Mengganti skill akan mengosongkan daftar soal. Lanjutkan?')
		)
			return;
		item.skill = next;
		item.questions = [];
		previewJobId = undefined;
	}

	function back() {
		if (pendingAction) return;
		if (!dirty || reloading || window.confirm('Buang perubahan question set yang belum disimpan?')) {
			onBack();
		}
	}

	function setMoveOpen(open: boolean) {
		if (pendingAction) return;
		moveOpen = open;
		if (open) {
			destination = null;
			moveError = '';
		}
	}

	async function mutate(action: 'save' | 'publish' | 'move', target?: AsyncSelectOption) {
		if (locked) return;
		if (action === 'publish' && (isNew || dirty || legacyPlacement)) return;
		if (action === 'move' && (!canMove || !target)) return;

		pendingAction = action;
		error = '';
		moveError = '';
		try {
			const body: Record<string, unknown> | undefined =
				action === 'publish' ? undefined : JSON.parse(payload);
			if (target && body) body[parent === 'lesson' ? 'lesson_id' : 'module_id'] = target.value;
			const result = await manageQuestionAdminContentUseCase.exec(
				action === 'publish' ? 'publish' : 'save',
				data.id,
				body
			);
			if (!active) return;
			if (target) {
				onMoved(target.label);
			} else if (action !== 'move') {
				await onSaved(result.id ?? data.id, action);
			}
		} catch (cause) {
			if (!active) return;
			if (cause instanceof HttpError && (cause.status === 401 || cause.status === 403)) {
				await goto(resolve(cause.status === 401 ? '/signin' : '/dashboard'));
				return;
			}
			const message = cause instanceof Error ? cause.message : 'Gagal memperbarui question set.';
			if (action === 'move') moveError = message;
			else error = message;
		} finally {
			pendingAction = null;
		}
	}

	function save(event: SubmitEvent) {
		event.preventDefault();
		if (locked) return;
		if (legacyPlacement) {
			if (!(event.submitter instanceof HTMLButtonElement) || event.submitter.value !== 'keep') return;
			if (!window.confirm(`Simpan ulang draft di “${parentTitle}”?`)) return;
		}
		void mutate('save');
	}
</script>

<div class="min-w-0 space-y-6">
	<Button variant="outline" type="button" disabled={pendingAction !== null} onclick={back}>
		<ArrowLeft /> Kembali ke daftar
	</Button>
	<header class="flex flex-wrap items-start justify-between gap-3">
		<div class="min-w-0 space-y-2">
			<h2 class="text-xl font-semibold">{isNew ? 'Buat Question Set' : 'Edit Question Set'}</h2>
			<div class="flex flex-wrap items-center gap-2">
				<StatusBadge item={{ is_published: published }} />
				{#if data.record?.version}
					<span class="text-sm text-muted-foreground">v{String(data.record.version)}</span>
				{/if}
				{#if data.draft}
					<span class="text-xs text-muted-foreground">Ada perubahan draft</span>
				{/if}
			</div>
		</div>
		{#if item.skill === 'reading'}
			<QuestionAIGenerator
				title={item.title}
				questions={item.questions}
				aiJobId={previewJobId}
				disabled={locked}
				apply={(questions) => (item.questions = [...item.questions, ...questions])}
			/>
		{/if}
	</header>

	{#if error}
		<p role="alert" class="rounded-lg border border-destructive p-4 text-sm text-destructive">
			{error}
		</p>
	{/if}
	{#if published}
		<p class="text-sm text-muted-foreground">Question set yang sudah terbit tidak dapat dipindahkan.</p>
	{/if}
	{#if legacyPlacement}
		<div class="space-y-2 rounded-lg border p-4 text-sm" role="status">
			<p>
				Draft ini memilih “{legacyPlacement.title}” ({legacyPlacement.kind}) sebagai induk.
				Pilihan itu belum diterapkan. Simpan ulang untuk tetap di sini atau gunakan Pindahkan
				jika tersedia.
			</p>
			<Button type="submit" form="question-set-form" value="keep" variant="outline" disabled={locked}>
				Tetap di sini
			</Button>
		</div>
	{/if}

	<form id="question-set-form" onsubmit={save}>
		<Input type="hidden" name="payload" value={payload} />
		<fieldset class="min-w-0" disabled={locked} inert={locked}>
			<Card.Root class="gap-4 px-(--card-spacing)">
				<dl class="grid gap-4 text-sm sm:grid-cols-2">
					<div>
						<dt class="text-muted-foreground">Jenis</dt>
						<dd class="font-medium">{kindLabel}</dd>
					</div>
					<div class="min-w-0">
						<dt class="text-muted-foreground">{parent === 'lesson' ? 'Lesson' : 'Module'}</dt>
						<dd class="font-medium wrap-break-word">{parentTitle}</dd>
					</div>
				</dl>
				<div class="grid gap-4 sm:grid-cols-2">
					<label class="block text-sm font-medium">
						Judul set
						<Input bind:value={item.title} required maxlength={160} class="mt-2 h-10" />
					</label>
					{#if published}
						<div class="text-sm font-medium">
							<p>Skill</p>
							<p class="mt-2">{skillOptions.find((option) => option.value === item.skill)?.label ?? item.skill}</p>
						</div>
					{:else}
						<div class="text-sm font-medium">
							<p>Skill</p>
							<ManagementSelect
								aria-label="Skill"
								bind:value={() => item.skill, changeSkill}
								options={skillOptions}
								class="mt-2"
							/>
						</div>
					{/if}
					<label class="block text-sm font-medium">
						KKM (0–100)
						<Input
							bind:value={item.passing_score}
							type="number"
							min="0"
							max="100"
							class="mt-2 h-10"
						/>
					</label>
					<label class="block text-sm font-medium">
						Urutan
						<Input bind:value={item.order_index} type="number" min="0" class="mt-2 h-10" />
					</label>
					<label class="block text-sm font-medium">
						Jumlah soal dipilih (kosong = semua)
						<Input
							type="number"
							min="1"
							value={item.total_questions ?? ''}
							oninput={(event) => {
								const value = event.currentTarget.value;
								item.total_questions = value === '' ? null : Number(value);
							}}
							class="mt-2 h-10"
						/>
					</label>
					<label class="block text-sm font-medium">
						Batas detik (kosong/0 = tanpa batas)
						<Input
							type="number"
							min="0"
							value={item.time_limit_seconds ?? ''}
							oninput={(event) => {
								const value = event.currentTarget.value;
								item.time_limit_seconds = value === '' ? null : Number(value);
							}}
							class="mt-2 h-10"
						/>
					</label>
					<label class="block text-sm font-medium">
						Maksimum attempt (kosong = bebas)
						<Input
							type="number"
							min="1"
							value={item.max_attempts ?? ''}
							oninput={(event) => {
								const value = event.currentTarget.value;
								item.max_attempts = value === '' ? null : Number(value);
							}}
							class="mt-2 h-10"
						/>
					</label>
					<label class="block text-sm font-medium">
						Jeda menit
						<Input bind:value={item.cooldown_minutes} type="number" min="0" class="mt-2 h-10" />
					</label>
					<label class="flex items-center gap-2 text-sm">
						<Checkbox bind:checked={item.shuffle_questions} />
						Acak soal
					</label>
				</div>
			</Card.Root>
			<QuestionSetQuestionsEditor
				bind:questions={item.questions}
				skill={item.skill}
				templates={data.templates}
			/>
		</fieldset>
	</form>

	{#if !isNew && dirty}
		<p class="text-sm text-muted-foreground">Simpan draft sebelum menerbitkan.</p>
	{/if}
	<div class="flex flex-wrap gap-3">
		<Button
			type="submit"
			form="question-set-form"
			disabled={locked || Boolean(legacyPlacement)}
			isLoading={pendingAction === 'save'}
		>
			Simpan Draft
		</Button>
		{#if !isNew}
			<Button
				type="button"
				variant="outline"
				disabled={locked || dirty || Boolean(legacyPlacement)}
				isLoading={pendingAction === 'publish'}
				onclick={() => mutate('publish')}
			>
				{published && data.draft ? 'Terbitkan Perubahan' : 'Terbitkan'}
			</Button>
		{/if}
		{#if canMove}
			<Button type="button" variant="outline" disabled={locked} onclick={() => setMoveOpen(true)}>
				Pindahkan
			</Button>
		{/if}
	</div>
</div>

<Dialog.Root bind:open={() => moveOpen, setMoveOpen}>
	<Dialog.Content>
		<Dialog.Header>
			<Dialog.Title>Pindahkan question set</Dialog.Title>
			<Dialog.Description>
				{#if destination}
					Pindahkan “{item.title}” dari “{parentTitle}” ke “{destination.label}”?
				{:else}
					Pilih tujuan untuk draft “{item.title}”.
				{/if}
			</Dialog.Description>
		</Dialog.Header>
		<div inert={pendingAction !== null}>
			<ManagementAsyncSelect
				id="question-set-move-target"
				label={parent === 'lesson' ? 'Lesson tujuan' : 'Module tujuan'}
				placeholder={parent === 'lesson' ? 'Cari lesson...' : 'Cari module...'}
				search={(query) => searchQuestionSetParents(parent, query, parentId)}
				value={destination}
				onValueChange={(option) => (destination = option)}
			/>
		</div>
		{#if moveError}<p role="alert" class="text-sm text-destructive">{moveError}</p>{/if}
		<Dialog.Footer>
			<Button type="button" variant="outline" disabled={locked} onclick={() => setMoveOpen(false)}>
				Batal
			</Button>
			<Button
				type="button"
				disabled={locked || !destination}
				isLoading={pendingAction === 'move'}
				onclick={() => destination && mutate('move', destination)}
			>
				Pindahkan
			</Button>
		</Dialog.Footer>
	</Dialog.Content>
</Dialog.Root>
