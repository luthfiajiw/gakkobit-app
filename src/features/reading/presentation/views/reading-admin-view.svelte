<script lang="ts">
	import { goto, invalidate } from '$app/navigation';
	import { resolve } from '$app/paths';
	import type { ResolvedPathname } from '$app/types';
	import { page } from '$app/state';
	import {
	deleteReadingAdminUseCase
} from '$dependencies/reading.dependency';
	import { DataTable } from '$lib/components/data-table';
	import ManagementPageHeader from '$lib/components/management-page-header.svelte';
	import ManagementSelect from '$lib/components/management-select.svelte';
	import { Button } from '$lib/components/ui/button/index.js';
	import * as Dialog from '$lib/components/ui/dialog/index.js';
	import type { PaginationMeta } from '$lib/models/pagination.model';
	import {
		READING_LEVELS,
		ReadingApiError,
		type AdminReadingSummary
	} from '../../domain/entities/reading.entity';
	import { createReadingAdminColumns } from '../components/reading-admin-columns';
	import { Plus } from '@lucide/svelte';

	interface Props {
		items: AdminReadingSummary[];
		meta?: PaginationMeta;
	}

	let { items, meta }: Props = $props();

	let busy = $state(false);
	let errorMessage = $state('');
	let noticeMessage = $state('');
	let deleting = $state<AdminReadingSummary | null>(null);
	let deleteOpen = $state(false);

	const currentLevel = $derived(page.url.searchParams.get('level') ?? 'all');
	const currentStatus = $derived(page.url.searchParams.get('status') ?? 'all');

	const columns = createReadingAdminColumns((item) => {
		deleting = item;
		deleteOpen = true;
	});

	function updateFilter(key: 'level' | 'status', value: string) {
		const url = new URL(page.url);
		if (value === 'all') {
			url.searchParams.delete(key);
		} else {
			url.searchParams.set(key, value);
		}
		url.searchParams.delete('page');
		void goto(`${resolve('/(protected)/admin/dokkai')}${url.search}` as ResolvedPathname, {
			keepFocus: true,
			noScroll: true,
			replaceState: true
		});
	}

	async function confirmDelete() {
		if (!deleting || busy) return;
		busy = true;
		errorMessage = '';
		noticeMessage = '';
		try {
			await deleteReadingAdminUseCase.exec(deleting.id);
			noticeMessage = `Bacaan “${deleting.title}” berhasil dihapus.`;
			deleteOpen = false;
			deleting = null;
			await invalidate('reading:admin-list');
		} catch (cause) {
			errorMessage = cause instanceof Error ? cause.message : 'Gagal menghapus bacaan.';
			if (cause instanceof ReadingApiError && cause.status === 401) {
				await goto(resolve('/signin'));
			}
		} finally {
			busy = false;
		}
	}
</script>

<div class="flex flex-col space-y-6">
	<ManagementPageHeader
		title="Dokkai - Bacaan"
		description="Kelola teks bacaan bahasa Jepang, tokenisasi furigana & arti kata otomatis, terjemahan per paragraf, dan soal pemahaman."
	/>

	{#if errorMessage}
		<p class="rounded-lg border p-4 text-sm border-destructive text-destructive" role="alert">{errorMessage}</p>
	{/if}
	{#if noticeMessage}
		<p
			class="rounded-lg border p-4 text-sm border-emerald-200 bg-emerald-50 text-emerald-900 dark:bg-emerald-950 dark:text-emerald-100"
			role="status"
		>
			{noticeMessage}
		</p>
	{/if}

	<DataTable
		data={items}
		{columns}
		{meta}
		getRowAttributes={(row) => ({ 'data-reading-id': row.id })}
		searchPlaceholder="Cari judul bacaan..."
		emptyMessage={items.length ? 'Bacaan tidak ditemukan' : 'Belum ada bacaan dokkai'}
	>
		{#snippet headerActions()}
			<div class="flex w-full flex-wrap items-center justify-between gap-2">
				<div class="flex flex-wrap items-center gap-2">
					<ManagementSelect
						aria-label="Filter level JLPT"
						value={currentLevel}
						options={[
							{ value: 'all', label: 'Semua level' },
							...READING_LEVELS.map((value) => ({ value, label: value }))
						]}
						class="h-9 bg-background text-muted-foreground sm:w-36"
						onchange={(val: string) => updateFilter('level', val)}
					/>
					<ManagementSelect
						aria-label="Filter status publikasi"
						value={currentStatus}
						options={[
							{ value: 'all', label: 'Semua status' },
							{ value: 'draft', label: 'Draft' },
							{ value: 'published', label: 'Terpublikasi' }
						]}
						class="h-9 bg-background text-muted-foreground sm:w-40"
						onchange={(val: string) => updateFilter('status', val)}
					/>
				</div>

				<Button href={resolve('/(protected)/admin/dokkai/[id]', { id: 'new' })} class="gap-1.5">
					<Plus class="size-4" />
					Buat Bacaan
				</Button>
			</div>
		{/snippet}
	</DataTable>
</div>

<Dialog.Root bind:open={deleteOpen}>
	<Dialog.Content>
		<Dialog.Header>
			<Dialog.Title>Hapus bacaan dokkai?</Dialog.Title>
			<Dialog.Description>
				Bacaan “{deleting?.title}” beserta seluruh soal pemahamannya akan dihapus.
			</Dialog.Description>
		</Dialog.Header>
		<Dialog.Footer>
			<Button variant="outline" disabled={busy} onclick={() => (deleteOpen = false)}>Batal</Button>
			<Button variant="destructive" disabled={busy} onclick={confirmDelete}>
				{busy ? 'Menghapus...' : 'Hapus'}
			</Button>
		</Dialog.Footer>
	</Dialog.Content>
</Dialog.Root>
