import { renderComponent } from '@tanstack/svelte-table';
import { DataTableColumnHeader, type DataTableColumnDef } from '$lib/components/data-table';
import type { AdminReadingSummary } from '../../domain/entities/reading.entity';
import ReadingAdminCells from './reading-admin-cells.svelte';

export function createReadingAdminColumns(
	onDelete: (item: AdminReadingSummary) => void
): DataTableColumnDef<AdminReadingSummary>[] {
	return [
		{
			accessorKey: 'title',
			header: ({ column }) => renderComponent(DataTableColumnHeader, { column, title: 'Judul Bacaan' }),
			cell: ({ row }) => renderComponent(ReadingAdminCells, { cell: 'title', row: row.original })
		},
		{
			accessorKey: 'level',
			header: ({ column }) => renderComponent(DataTableColumnHeader, { column, title: 'Level' }),
			cell: ({ row }) => renderComponent(ReadingAdminCells, { cell: 'level', row: row.original })
		},
		{
			accessorKey: 'question_count',
			header: 'Soal',
			cell: ({ row }) => renderComponent(ReadingAdminCells, { cell: 'stats', row: row.original }),
			enableSorting: false
		},
		{
			accessorKey: 'order_index',
			header: ({ column }) => renderComponent(DataTableColumnHeader, { column, title: 'Urutan' }),
			cell: ({ row }) => renderComponent(ReadingAdminCells, { cell: 'order', row: row.original })
		},
		{
			accessorKey: 'is_published',
			header: 'Status',
			cell: ({ row }) => renderComponent(ReadingAdminCells, { cell: 'status', row: row.original }),
			enableSorting: false
		},
		{
			id: 'actions',
			header: () => renderComponent(ReadingAdminCells, { cell: 'actions-header' }),
			cell: ({ row }) =>
				renderComponent(ReadingAdminCells, {
					cell: 'actions',
					row: row.original,
					onDelete
				}),
			enableSorting: false
		}
	];
}
