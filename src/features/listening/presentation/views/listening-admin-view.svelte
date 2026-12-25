<script lang="ts">
	import { goto, invalidate } from '$app/navigation';
	import { resolve } from '$app/paths';
	import type { ResolvedPathname } from '$app/types';
	import { page } from '$app/state';
	import {
	deleteListeningAdminSetUseCase
} from '$dependencies/listening.dependency';
	import { DataTable } from '$lib/components/data-table';
	import ManagementPageHeader from '$lib/components/management-page-header.svelte';
	import ManagementSelect from '$lib/components/management-select.svelte';
	import { Button } from '$lib/components/ui/button/index.js';
	import * as Dialog from '$lib/components/ui/dialog/index.js';
	import type { PaginationMeta } from '$lib/models/pagination.model';
	import {
		getListeningItemTypeMeta,
		LISTENING_ITEM_TYPES,
		LISTENING_LEVELS,
		ListeningApiError,
		type AdminListeningSetSummary
	} from '../../domain/entities/listening.entity';
	import { createListeningAdminColumns } from '../components/listening-admin-columns';
	import { Plus } from '@lucide/svelte';

	interface Props {
		items: AdminListeningSetSummary[];
		meta?: PaginationMeta;
	}

	let { items, meta }: Props = $props();

	let busy = $state(false);
	let errorMessage = $state('');
	let noticeMessage = $state('');
	let deleting = $state<AdminListeningSetSummary | null>(null);
	let deleteOpen = $state(false);

	const currentLevel = $derived(page.url.searchParams.get('level') ?? 'all');
	const currentType = $derived(page.url.searchParams.get('type') ?? 'all');
	const currentStatus = $derived(page.url.searchParams.get('status') ?? 'all');

	const columns = createListeningAdminColumns((item) => {
		deleting = item;
		deleteOpen = true;
	});

	function updateFilter(key: 'level' | 'type' | 'status', value: string) {
		const url = new URL(page.url);
		if (value === 'all') {
			url.searchParams.delete(key);
		} else {
			url.searchParams.set(key, value);
		}
		url.searchParams.delete('page');
		void goto(`${resolve('/(protected)/admin/choukai')}${url.search}` as ResolvedPathname, {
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
			await deleteListeningAdminSetUseCase.exec(deleting.id);
			noticeMessage = `Set choukai “${deleting.title}” berhasil dihapus.`;
			deleteOpen = false;
			deleting = null;
			await invalidate('listening:admin-list');
		} catch (cause) {
			errorMessage = cause instanceof Error ? cause.message : 'Gagal menghapus set choukai.';
			if (cause instanceof ListeningApiError && cause.status === 401) {
				await goto(resolve('/signin'));
			}
		} finally {
			busy = false;
		}
	}
</script>

<div class="flex flex-col space-y-6">
	<ManagementPageHeader
		title="Choukai - Menyimak"
		description="Kelola set soal menyimak JLPT, naskah multi-pembicara Azure TTS, gambar situasi/opsi, render audio MP3, dan pembahasan."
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
		getRowAttributes={(row) => ({ 'data-listening-set-id': row.id })}
		searchPlaceholder="Cari judul set choukai..."
		emptyMessage={items.length ? 'Set choukai tidak ditemukan' : 'Belum ada set choukai'}
	>
		{#snippet headerActions()}
			<div class="flex w-full flex-wrap items-center justify-between gap-2">
				<div class="flex flex-wrap items-center gap-2">
					<ManagementSelect
						aria-label="Filter level JLPT"
						value={currentLevel}
						options={[
							{ value: 'all', label: 'Semua level' },
							...LISTENING_LEVELS.map((value) => ({ value, label: value }))
						]}
						class="h-9 bg-background text-muted-foreground sm:w-36"
						onchange={(val: string) => updateFilter('level', val)}
					/>
					<ManagementSelect
						aria-label="Filter tipe choukai"
						value={currentType}
						options={[
							{ value: 'all', label: 'Semua tipe' },
							...LISTENING_ITEM_TYPES.map((value) => {
								const m = getListeningItemTypeMeta(value);
								return { value, label: `${m.shortLabel} (${m.japaneseLabel})` };
							})
						]}
						class="h-9 bg-background text-muted-foreground sm:w-48"
						onchange={(val: string) => updateFilter('type', val)}
					/>
					<ManagementSelect
						aria-label="Filter status publikasi"
						value={currentStatus}
						options={[
							{ value: 'all', label: 'Semua status' },
							{ value: 'published', label: 'Terpublikasi' },
							{ value: 'draft', label: 'Draft' }
						]}
						class="h-9 bg-background text-muted-foreground sm:w-40"
						onchange={(val: string) => updateFilter('status', val)}
					/>
				</div>

				<Button
					href={resolve('/(protected)/admin/choukai/[id]', { id: 'new' })}
					size="sm"
					class="gap-1.5"
				>
					<Plus class="size-4" aria-hidden="true" />
					Tambah Set Choukai
				</Button>
			</div>
		{/snippet}
	</DataTable>

	<Dialog.Root bind:open={deleteOpen}>
		<Dialog.Content class="sm:max-w-md">
			<Dialog.Header>
				<Dialog.Title>Hapus Set Choukai?</Dialog.Title>
				<Dialog.Description>
					Set choukai <strong>{deleting?.title}</strong> beserta seluruh soal dan riwayat percobaannya
					akan dihapus secara permanen.
				</Dialog.Description>
			</Dialog.Header>
			<Dialog.Footer>
				<Button type="button" variant="outline" disabled={busy} onclick={() => (deleteOpen = false)}>
					Batal
				</Button>
				<Button type="button" variant="destructive" disabled={busy} onclick={() => void confirmDelete()}>
					{busy ? 'Menghapus...' : 'Hapus Permanen'}
				</Button>
			</Dialog.Footer>
		</Dialog.Content>
	</Dialog.Root>
</div>
