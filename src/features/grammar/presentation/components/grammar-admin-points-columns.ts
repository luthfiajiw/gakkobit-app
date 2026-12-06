import { renderComponent } from '@tanstack/svelte-table';
import { DataTableColumnHeader, type DataTableColumnDef } from '$lib/components/data-table';
import type { AdminGrammarPointSummary } from '../../domain/entities/grammar.entity';
import GrammarAdminPointsCells from './grammar-admin-points-cells.svelte';

export function createGrammarAdminPointsColumns(
	onDelete: (point: AdminGrammarPointSummary) => void
): DataTableColumnDef<AdminGrammarPointSummary>[] {
	return [
		{
			accessorKey: 'pattern',
			header: ({ column }) => renderComponent(DataTableColumnHeader, { column, title: 'Pola' }),
			cell: ({ row }) =>
				renderComponent(GrammarAdminPointsCells, { cell: 'pattern', row: row.original })
		},
		{
			accessorKey: 'topic_title',
			header: 'Bab',
			cell: ({ row }) =>
				renderComponent(GrammarAdminPointsCells, { cell: 'topic', row: row.original }),
			enableSorting: false
		},
		{
			accessorKey: 'level',
			header: ({ column }) => renderComponent(DataTableColumnHeader, { column, title: 'Level' }),
			cell: ({ row }) =>
				renderComponent(GrammarAdminPointsCells, { cell: 'level', row: row.original })
		},
		{
			accessorKey: 'example_count',
			header: 'Contoh',
			cell: ({ row }) =>
				renderComponent(GrammarAdminPointsCells, { cell: 'examples', row: row.original }),
			enableSorting: false
		},
		{
			accessorKey: 'is_published',
			header: 'Status',
			cell: ({ row }) =>
				renderComponent(GrammarAdminPointsCells, { cell: 'status', row: row.original }),
			enableSorting: false
		},
		{
			id: 'actions',
			header: () => renderComponent(GrammarAdminPointsCells, { cell: 'actions-header' }),
			cell: ({ row }) =>
				renderComponent(GrammarAdminPointsCells, {
					cell: 'actions',
					row: row.original,
					onDelete
				}),
			enableSorting: false
		}
	];
}
