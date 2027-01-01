<script lang="ts">
	import { goto } from '$app/navigation';
	import { resolve } from '$app/paths';
	import { page } from '$app/state';
	import { onDestroy, onMount, tick, untrack } from 'svelte';
	import { ArrowLeft, Plus } from '@lucide/svelte';
	import {
		getQuestionAdminEditorUseCase,
		getQuestionAdminSetsUseCase,
		manageQuestionAdminContentUseCase
	} from '$dependencies/question.dependency';
	import type {
		QuestionAdminEditorData,
		QuestionAdminRecord
	} from '$features/question/domain/entities/question-admin.entity';
	import { HttpError } from '$lib/http/http-error';
	import { parsePaginationParams, type PaginatedResult } from '$lib/models/pagination.model';
	import { Button } from '$lib/components/ui/button';
	import * as Dialog from '$lib/components/ui/dialog';
	import ManagementSelect from '$lib/components/management-select.svelte';
	import { DataTable } from '$lib/components/data-table';
	import QuestionAdminContentForm from '../components/question-admin-content-form.svelte';
	import QuestionAdminSetSnapshot from '../components/question-admin-set-snapshot.svelte';
	import { createQuestionAdminSetsColumns } from '../components/question-admin-sets-columns';

	let {
		parent,
		id,
		title,
		archived
	}: { parent: 'lesson' | 'module'; id: string; title: string; archived: boolean } = $props();

	type Mode = 'list' | 'editor' | 'history' | 'snapshot';
	type DetailRequest = { id: string; lineageId?: string; savedAction?: 'save' | 'publish' };
	const scope = $derived(
		parent === 'lesson' ? { kind: 'practice', lesson_id: id } : { kind: 'final_exam', module_id: id }
	);
	const linkedNew = untrack(() =>
		page.url.searchParams.get('tab') === 'questions' && page.url.searchParams.get('set') === 'new'
	);
	const startNew = untrack(() => linkedNew && !archived);
	let aiJobId = $state(untrack(() => startNew ? page.url.searchParams.get('ai_job') ?? undefined : undefined));
	let mode = $state<Mode>(startNew ? 'editor' : 'list');
	let detail = $state.raw<QuestionAdminEditorData | null>(untrack(() => startNew ? newSet() : null));
	let detailRequest = $state.raw<DetailRequest | null>(null);
	let detailLoading = $state(false);
	let detailError = $state('');
	let detailVersion = 0;
	let editorRevision = $state(0);
	let message = $state('');
	let notice = $state('');
	let root: HTMLDivElement;
	let listScroll: number | undefined;
	const viewMode: Mode = $derived(archived && mode === 'editor' && detail ? (detail.record ? 'snapshot' : 'list') : mode);

	let list = $state.raw<PaginatedResult<QuestionAdminRecord>>();
	let listError = $state('');
	let listLoading = $state(true);
	let listRevision = $state(0);
	const pagination = $derived(parsePaginationParams(page.url));
	const currentPage = $derived(pagination.page);
	const currentLimit = $derived(pagination.limit);
	const search = $derived(pagination.search);
	const skill = $derived(page.url.searchParams.get('skill') ?? 'all');
	const status = $derived(page.url.searchParams.get('status') ?? 'all');
	const filtered = $derived(Boolean(search || skill !== 'all' || status !== 'all'));

	let historySet = $state.raw<QuestionAdminRecord | null>(null);
	let historyPage = $state(1);
	let historyRevision = $state(0);
	let history = $state.raw<PaginatedResult<QuestionAdminRecord>>();
	let historyLoading = $state(false);
	let historyError = $state('');

	let deleting = $state.raw<QuestionAdminRecord | null>(null);
	let busy = $state(false);
	let active = true;
	onDestroy(() => {
		active = false;
		detailVersion++;
	});

	const skillOptions = [
		{ value: 'all', label: 'Semua skill' },
		{ value: 'reading', label: 'Reading' },
		{ value: 'writing', label: 'Writing' }
	];
	const statusOptions = [
		{ value: 'all', label: 'Semua status' },
		{ value: 'published', label: 'Terbit' },
		{ value: 'draft', label: 'Draft' },
		{ value: 'archived', label: 'Arsip' }
	];
	const columns = $derived(
		createQuestionAdminSetsColumns({ onEdit: openSet, onHistory: openHistory, onDelete: askDelete, readOnly: archived })
	);

	onMount(() => {
		if (!linkedNew) return;
		const url = new URL(page.url);
		url.searchParams.delete('set');
		url.searchParams.delete('ai_job');
		void replaceUrl(url);
	});

	function replaceUrl(url: URL) {
		// eslint-disable-next-line svelte/no-navigation-without-resolve -- the URL is cloned from page.url.
		return goto(url, { keepFocus: true, noScroll: true, replaceState: true });
	}

	function updateFilter(key: 'skill' | 'status', value: string) {
		const url = new URL(page.url);
		if (value === 'all') url.searchParams.delete(key);
		else url.searchParams.set(key, value);
		url.searchParams.delete('page');
		void replaceUrl(url);
	}

	function redirectAuth(cause: unknown) {
		if (!(cause instanceof HttpError) || (cause.status !== 401 && cause.status !== 403)) return false;
		void goto(resolve(cause.status === 401 ? '/signin' : '/dashboard'));
		return true;
	}

	$effect(() => {
		const query = { ...scope, page: currentPage, limit: currentLimit, search, skill, status };
		void listRevision;
		let current = true;
		listLoading = true;
		listError = '';
		void (async () => {
			try {
				const result = await getQuestionAdminSetsUseCase.exec(query);
				if (!current) return;
				const lastPage = Math.max(1, result.meta.total_pages);
				if (query.page > lastPage && !result.items.length) {
					const url = new URL(page.url);
					if (lastPage === 1) url.searchParams.delete('page');
					else url.searchParams.set('page', String(lastPage));
					await replaceUrl(url);
					return;
				}
				list = result;
			} catch (cause) {
				if (current && !redirectAuth(cause)) {
					list = undefined;
					listError = cause instanceof Error ? cause.message : 'Gagal memuat question set.';
				}
			} finally {
				if (current) listLoading = false;
			}
		})();
		return () => { current = false; };
	});

	$effect(() => {
		const lineageId = historySet?.lineage_id;
		if (!lineageId) return;
		const query = { ...scope, lineage_id: lineageId, page: historyPage, limit: 10 };
		void historyRevision;
		let current = true;
		historyLoading = true;
		historyError = '';
		void (async () => {
			try {
				const result = await getQuestionAdminSetsUseCase.exec(query);
				if (current) history = result;
			} catch (cause) {
				if (current && !redirectAuth(cause)) {
					history = undefined;
					historyError = cause instanceof Error ? cause.message : 'Gagal memuat riwayat versi.';
				}
			} finally {
				if (current) historyLoading = false;
			}
		})();
		return () => { current = false; };
	});

	function newSet(): QuestionAdminEditorData {
		return {
			kind: 'question_set',
			id: 'new',
			parentId: parent === 'lesson' ? id : null,
			record: null,
			draft: null,
			targetTitle: title,
			templates: []
		};
	}

	function leaveList() {
		listScroll = window.scrollY;
		message = '';
		notice = '';
		if (root.getBoundingClientRect().top < 0) root.scrollIntoView({ block: 'start' });
	}

	function openNew() {
		leaveList();
		detail = newSet();
		mode = 'editor';
	}

	function openSet(set: QuestionAdminRecord) {
		leaveList();
		mode = 'editor';
		void loadDetail({ id: set.id });
	}

	function openHistory(set: QuestionAdminRecord) {
		leaveList();
		history = undefined;
		historySet = set;
		historyPage = 1;
		mode = 'history';
	}

	function openSnapshot(set: QuestionAdminRecord, lineageId: string) {
		message = '';
		mode = 'snapshot';
		void loadDetail({ id: set.id, lineageId });
	}

	function clearDetail() {
		detailVersion++;
		detail = null;
		detailRequest = null;
		detailError = '';
		detailLoading = false;
		aiJobId = undefined;
	}

	function backToList() {
		clearDetail();
		historySet = null;
		mode = 'list';
		const scroll = listScroll;
		listScroll = undefined;
		if (scroll !== undefined) {
			void tick().then(() => {
				if (active && mode === 'list' && page.url.searchParams.get('tab') === 'questions') {
					window.scrollTo({ top: scroll });
				}
			});
		}
	}

	function closeDetail() {
		if (detailRequest?.lineageId) {
			clearDetail();
			mode = 'history';
		} else {
			backToList();
		}
	}

	function unavailable() {
		if (detailRequest?.lineageId) historyRevision++;
		closeDetail();
		listRevision++;
		message = 'Question set tidak lagi tersedia di sini.';
	}

	async function loadDetail(request: DetailRequest) {
		const version = ++detailVersion;
		detailRequest = request;
		detailLoading = true;
		detailError = '';
		try {
			const data = await getQuestionAdminEditorUseCase.exec(request.id, null, {
				snapshot: Boolean(request.lineageId || archived)
			});
			if (version !== detailVersion) return;
			const record = data.record;
			if (
				!record ||
				record.kind !== scope.kind ||
				record[parent === 'lesson' ? 'lesson_id' : 'module_id'] !== id ||
				(request.lineageId && record.lineage_id !== request.lineageId)
			) {
				unavailable();
				return;
			}
			detail = data;
			editorRevision++;
			aiJobId = undefined;
			mode = request.lineageId || record.is_historical || record.archived_at || archived ? 'snapshot' : 'editor';
			if (request.savedAction) {
				notice = request.savedAction === 'save' ? 'Draft berhasil disimpan.' : 'Konten berhasil diterbitkan.';
			}
		} catch (cause) {
			if (version !== detailVersion || redirectAuth(cause)) return;
			if (cause instanceof HttpError && cause.status === 404) unavailable();
			else detailError = cause instanceof Error ? cause.message : 'Gagal memuat question set.';
		} finally {
			if (version === detailVersion) detailLoading = false;
		}
	}

	function saved(id: string, savedAction: 'save' | 'publish') {
		listRevision++;
		notice = '';
		return loadDetail({ id, savedAction });
	}

	function moved(destination: string) {
		backToList();
		listRevision++;
		notice = `Question set berhasil dipindahkan ke “${destination}”.`;
	}

	function askDelete(set: QuestionAdminRecord) {
		if (!archived && !busy) deleting = set;
	}

	function setDeleteOpen(open: boolean) {
		if (!open && !busy) deleting = null;
	}

	async function mutateRow(action: 'remove' | 'restore', setId: string, setTitle: string) {
		if (archived || busy) return;
		busy = true;
		message = '';
		notice = '';
		try {
			await manageQuestionAdminContentUseCase.exec(action, setId);
			if (!active) return;
			if (action === 'restore') backToList();
			listRevision++;
			notice = action === 'restore'
				? 'Arsip dipulihkan sebagai draft.'
				: `Question set “${setTitle}” berhasil dihapus.`;
		} catch (cause) {
			if (active && !redirectAuth(cause)) {
				message = cause instanceof Error ? cause.message : 'Gagal memperbarui question set.';
			}
		} finally {
			deleting = null;
			busy = false;
		}
	}
</script>

{#snippet feedback(error: string, retry: () => void)}
	<div class="flex flex-wrap items-center gap-3 rounded-lg border border-destructive p-4 text-sm text-destructive">
		<p role="alert">{error}</p>
		<Button type="button" variant="outline" onclick={retry}>Coba lagi</Button>
	</div>
{/snippet}

<div class="min-w-0 space-y-4" bind:this={root}>
	{#if archived}
		<p class="rounded-lg border p-4 text-sm text-muted-foreground" role="status">
			{parent === 'lesson' ? 'Lesson' : 'Module'} ini diarsipkan. Pulihkan induk untuk mengelola question set.
		</p>
	{/if}
	{#if message}
		<p class="rounded-lg border border-destructive p-4 text-sm text-destructive" role="alert">{message}</p>
	{/if}
	{#if notice}
		<p class="rounded-lg border p-4 text-sm" role="status">{notice}</p>
	{/if}

	<div hidden={viewMode !== 'list'}>
		{#if listError}
			<div class="mb-4">{@render feedback(listError, () => listRevision++)}</div>
		{/if}
		<DataTable
			data={list?.items ?? []}
			{columns}
			meta={list?.meta}
			loading={listLoading}
			class="min-w-0 [&>div:first-child]:flex-wrap"
			searchPlaceholder="Cari question set..."
			emptyMessage={listError
				? 'Daftar tidak tersedia.'
				: filtered
					? 'Tidak ada question set yang cocok dengan filter.'
					: parent === 'lesson'
						? 'Belum ada question set untuk lesson ini.'
						: 'Belum ada ujian akhir untuk module ini.'}
		>
			{#snippet headerActions()}
				<div class="flex min-w-0 flex-1 basis-72 flex-wrap items-center gap-2">
					<ManagementSelect
						value={skill}
						options={skillOptions}
						aria-label="Filter skill"
						class="h-9 w-auto bg-background text-muted-foreground"
						onchange={(value) => updateFilter('skill', value)}
					/>
					<ManagementSelect
						value={status}
						options={statusOptions}
						aria-label="Filter status"
						class="h-9 w-auto bg-background text-muted-foreground"
						onchange={(value) => updateFilter('status', value)}
					/>
					{#if !archived}
						<Button type="button" onclick={openNew} class="sm:ml-auto">
							<Plus /> {parent === 'lesson' ? 'Buat Question Set' : 'Buat Ujian Akhir'}
						</Button>
					{/if}
				</div>
			{/snippet}
		</DataTable>
	</div>

	{#if viewMode === 'history' && historySet?.lineage_id}
		{@const lineageId = historySet.lineage_id}
		<Button type="button" variant="outline" onclick={backToList}><ArrowLeft /> Kembali ke daftar</Button>
		<div>
			<h2 class="text-xl font-semibold">Riwayat versi</h2>
			<p class="text-sm break-words text-muted-foreground">{historySet.title}</p>
		</div>
		{#if historyLoading}
			<p role="status" class="text-sm text-muted-foreground">Memuat riwayat versi...</p>
		{:else if historyError}
			{@render feedback(historyError, () => historyRevision++)}
		{:else if history?.items.length}
			<ul class="divide-y rounded-lg border">
				{#each history.items as set (set.id)}
					<li class="flex items-center justify-between gap-3 p-3">
						<div class="min-w-0 text-sm break-words">
							<p class="font-semibold">{set.title}</p>
							<p class="text-muted-foreground">v{set.version ?? 1} · Versi lama</p>
						</div>
						<Button type="button" variant="outline" aria-label={`Lihat v${set.version ?? 1}`} onclick={() => openSnapshot(set, lineageId)}>Lihat</Button>
					</li>
				{/each}
			</ul>
		{:else}
			<p class="text-sm text-muted-foreground">Belum ada versi sebelumnya.</p>
		{/if}
		{#if history && history.meta.total_pages > 1}
			<div class="flex flex-wrap items-center gap-2">
				<Button type="button" variant="outline" disabled={historyLoading || historyPage <= 1} onclick={() => historyPage--}>Sebelumnya</Button>
				<span class="text-sm text-muted-foreground">Halaman {historyPage} dari {history.meta.total_pages}</span>
				<Button type="button" variant="outline" disabled={historyLoading || historyPage >= history.meta.total_pages} onclick={() => historyPage++}>Berikutnya</Button>
			</div>
		{/if}
	{:else if viewMode === 'editor' || viewMode === 'snapshot'}
		{#if detailError && detailRequest}
			{@const request = detailRequest}
			{#if request.savedAction}
				<p class="text-sm text-muted-foreground">Perubahan tersimpan, tetapi editor belum dapat dimuat ulang.</p>
			{/if}
			{@render feedback(detailError, () => void loadDetail(request))}
		{:else if detailLoading}
			<p role="status" class="text-sm text-muted-foreground">Memuat question set...</p>
		{/if}
		{#if viewMode === 'editor' && detail}
			{#key `${detail.id}:${editorRevision}`}
				<QuestionAdminContentForm
					data={detail}
					{parent}
					parentId={id}
					parentTitle={title}
					{aiJobId}
					onBack={backToList}
					onSaved={saved}
					onMoved={moved}
					reloading={Boolean(detailRequest?.savedAction && (detailLoading || detailError))}
				/>
			{/key}
		{:else}
			<Button type="button" variant="outline" disabled={busy} onclick={closeDetail}>
				<ArrowLeft /> {detailRequest?.lineageId ? 'Kembali ke riwayat' : 'Kembali ke daftar'}
			</Button>
			{#if viewMode === 'snapshot' && detail?.record}
				{@const record = detail.record}
				{@const historical = Boolean(record.is_historical || detailRequest?.lineageId)}
				<QuestionAdminSetSnapshot data={detail} {historical} />
				{#if !archived && !historical && record.archived_at}
					{@const setId = detail.id}
					<Button type="button" variant="outline" disabled={busy} onclick={() => mutateRow('restore', setId, String(record.title))}>Pulihkan</Button>
				{/if}
			{/if}
		{/if}
	{/if}
</div>

<Dialog.Root bind:open={() => deleting !== null, setDeleteOpen}>
	<Dialog.Content>
		<Dialog.Header>
			<Dialog.Title>Hapus question set?</Dialog.Title>
			<Dialog.Description>
				Question set “{deleting?.title}” akan dihapus permanen. Penghapusan akan ditolak jika
				question set sudah memiliki relasi dengan tabel lain atau riwayat attempt siswa.
			</Dialog.Description>
		</Dialog.Header>
		<Dialog.Footer>
			<Button type="button" variant="outline" disabled={busy} onclick={() => setDeleteOpen(false)}>Batal</Button>
			<Button type="button" variant="destructive" disabled={busy} onclick={() => deleting && mutateRow('remove', deleting.id, deleting.title)}>
				{busy ? 'Menghapus...' : 'Hapus Question Set'}
			</Button>
		</Dialog.Footer>
	</Dialog.Content>
</Dialog.Root>
