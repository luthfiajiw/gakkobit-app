import { renderComponent } from '@tanstack/svelte-table';
import { DataTableColumnHeader, type DataTableColumnDef } from '$lib/components/data-table';
import type { AdminKanjiSummary } from '../../domain/entities/kanji.entity';
import KanjiAdminCells from './kanji-admin-cells.svelte';

export function createKanjiAdminColumns(): DataTableColumnDef<AdminKanjiSummary>[] {
	return [
		{
			accessorKey: 'character',
			header: ({ column }) =>
				renderComponent(DataTableColumnHeader, { column, title: 'Kanji' }),
			cell: ({ row }) => renderComponent(KanjiAdminCells, { cell: 'character', row: row.original })
		},
		{
			accessorKey: 'level',
			header: ({ column }) => renderComponent(DataTableColumnHeader, { column, title: 'Level' }),
			cell: ({ row }) => renderComponent(KanjiAdminCells, { cell: 'level', row: row.original })
		},
		{
			accessorKey: 'meanings_id',
			header: 'Arti (ID / Ref EN)',
			cell: ({ row }) => renderComponent(KanjiAdminCells, { cell: 'meanings', row: row.original }),
			enableSorting: false
		},
		{
			id: 'readings',
			header: 'Bacaan',
			cell: ({ row }) => renderComponent(KanjiAdminCells, { cell: 'readings', row: row.original }),
			enableSorting: false
		},
		{
			accessorKey: 'order_index',
			header: ({ column }) => renderComponent(DataTableColumnHeader, { column, title: 'Urutan' }),
			cell: ({ row }) => renderComponent(KanjiAdminCells, { cell: 'order', row: row.original })
		},
		{
			accessorKey: 'is_published',
			header: 'Status',
			cell: ({ row }) => renderComponent(KanjiAdminCells, { cell: 'status', row: row.original }),
			enableSorting: false
		},
		{
			id: 'actions',
			header: () => renderComponent(KanjiAdminCells, { cell: 'actions-header' }),
			cell: ({ row }) => renderComponent(KanjiAdminCells, { cell: 'actions', row: row.original }),
			enableSorting: false
		}
	];
}
