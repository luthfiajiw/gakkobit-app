<script lang="ts">
	import { goto } from '$app/navigation';
	import { resolve } from '$app/paths';
	import type { ResolvedPathname } from '$app/types';
	import { page } from '$app/state';
	import { DataTable } from '$lib/components/data-table';
	import ManagementPageHeader from '$lib/components/management-page-header.svelte';
	import ManagementSelect from '$lib/components/management-select.svelte';
	import { Button } from '$lib/components/ui/button/index.js';
	import type { PaginationMeta } from '$lib/models/pagination.model';
	import { KANJI_LEVELS, type AdminKanjiSummary } from '../../domain/entities/kanji.entity';
	import { createKanjiAdminColumns } from '../components/kanji-admin-columns';
	import { BookBookmark as BookMarked } from '@lucide/svelte';

	interface Props {
		items: AdminKanjiSummary[];
		meta?: PaginationMeta;
	}

	let { items, meta }: Props = $props();

	const currentLevel = $derived(page.url.searchParams.get('level') ?? 'all');
	const currentStatus = $derived(page.url.searchParams.get('status') ?? 'all');
	const columns = createKanjiAdminColumns();

	function updateFilter(key: 'level' | 'status', value: string) {
		const url = new URL(page.url);
		if (value === 'all') {
			url.searchParams.delete(key);
		} else {
			url.searchParams.set(key, value);
		}
		url.searchParams.delete('page');
		void goto(`${resolve('/(protected)/admin/kanji')}${url.search}` as ResolvedPathname, {
			keepFocus: true,
			noScroll: true,
			replaceState: true
		});
	}
</script>

<div class="flex flex-col space-y-6">
	<ManagementPageHeader
		title="Kanji"
		description="Isi arti bahasa Indonesia, kurasi contoh kata, dan publikasikan kanji secara bertahap dari draft."
	>
		{#snippet actions()}
			<Button href={resolve('/(protected)/admin/kanji/radicals')} variant="outline" class="gap-2">
				<BookMarked class="size-4" aria-hidden="true" />
				Radikal Kangxi (214)
			</Button>
		{/snippet}
	</ManagementPageHeader>

	<DataTable
		data={items}
		{columns}
		{meta}
		getRowAttributes={(row) => ({ 'data-kanji-id': row.id })}
		searchPlaceholder="Cari karakter, arti, atau bacaan..."
		emptyMessage={items.length ? 'Kanji tidak ditemukan' : 'Belum ada data kanji'}
	>
		{#snippet headerActions()}
			<div class="flex flex-wrap items-center gap-2">
				<ManagementSelect
					aria-label="Filter level JLPT"
					value={currentLevel}
					options={[
						{ value: 'all', label: 'Semua level' },
						...KANJI_LEVELS.map((value) => ({ value, label: value }))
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
		{/snippet}
	</DataTable>
</div>
