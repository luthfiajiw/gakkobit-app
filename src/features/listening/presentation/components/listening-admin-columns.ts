import { renderComponent } from '@tanstack/svelte-table';
import { DataTableColumnHeader, type DataTableColumnDef } from '$lib/components/data-table';
import type { AdminListeningSetSummary } from '../../domain/entities/listening.entity';
import ListeningAdminCells from './listening-admin-cells.svelte';

export function createListeningAdminColumns(
	onDelete: (item: AdminListeningSetSummary) => void
): DataTableColumnDef<AdminListeningSetSummary>[] {
	return [
		{
			accessorKey: 'title',
			header: ({ column }) =>
				renderComponent(DataTableColumnHeader, { column, title: 'Judul Set' }),
			cell: ({ row }) => renderComponent(ListeningAdminCells, { cell: 'title', row: row.original })
		},
		{
			accessorKey: 'level',
			header: ({ column }) => renderComponent(DataTableColumnHeader, { column, title: 'Level' }),
			cell: ({ row }) => renderComponent(ListeningAdminCells, { cell: 'level', row: row.original })
		},
		{
			accessorKey: 'item_type',
			header: 'Tipe JLPT',
			cell: ({ row }) => renderComponent(ListeningAdminCells, { cell: 'type', row: row.original }),
			enableSorting: false
		},
		{
			accessorKey: 'item_count',
			header: 'Soal',
			cell: ({ row }) => renderComponent(ListeningAdminCells, { cell: 'items', row: row.original }),
			enableSorting: false
		},
		{
			accessorKey: 'order_index',
			header: ({ column }) => renderComponent(DataTableColumnHeader, { column, title: 'Urutan' }),
			cell: ({ row }) => renderComponent(ListeningAdminCells, { cell: 'order', row: row.original })
		},
		{
			accessorKey: 'is_published',
			header: 'Status',
			cell: ({ row }) =>
				renderComponent(ListeningAdminCells, { cell: 'status', row: row.original }),
			enableSorting: false
		},
		{
			id: 'actions',
			header: () => renderComponent(ListeningAdminCells, { cell: 'actions-header' }),
			cell: ({ row }) =>
				renderComponent(ListeningAdminCells, {
					cell: 'actions',
					row: row.original,
					onDelete
				}),
			enableSorting: false
		}
	];
}
