import { renderComponent } from '@tanstack/svelte-table';
import { DataTableColumnHeader, type DataTableColumnDef } from '$lib/components/data-table';
import type { AdminGrammarTopic } from '../../domain/entities/grammar.entity';
import GrammarAdminTopicsCells from './grammar-admin-topics-cells.svelte';

export function createGrammarAdminTopicsColumns(
	onDelete: (topic: AdminGrammarTopic) => void
): DataTableColumnDef<AdminGrammarTopic>[] {
	return [
		{
			accessorKey: 'title',
			header: ({ column }) =>
				renderComponent(DataTableColumnHeader, { column, title: 'Bab / Topik' }),
			cell: ({ row }) =>
				renderComponent(GrammarAdminTopicsCells, { cell: 'title', row: row.original })
		},
		{
			accessorKey: 'level',
			header: ({ column }) => renderComponent(DataTableColumnHeader, { column, title: 'Level' }),
			cell: ({ row }) =>
				renderComponent(GrammarAdminTopicsCells, { cell: 'level', row: row.original })
		},
		{
			accessorKey: 'point_count',
			header: 'Pola',
			cell: ({ row }) =>
				renderComponent(GrammarAdminTopicsCells, { cell: 'points', row: row.original }),
			enableSorting: false
		},
		{
			accessorKey: 'order_index',
			header: ({ column }) => renderComponent(DataTableColumnHeader, { column, title: 'Urutan' }),
			cell: ({ row }) =>
				renderComponent(GrammarAdminTopicsCells, { cell: 'order', row: row.original })
		},
		{
			accessorKey: 'is_published',
			header: 'Status',
			cell: ({ row }) =>
				renderComponent(GrammarAdminTopicsCells, { cell: 'status', row: row.original }),
			enableSorting: false
		},
		{
			id: 'actions',
			header: () => renderComponent(GrammarAdminTopicsCells, { cell: 'actions-header' }),
			cell: ({ row }) =>
				renderComponent(GrammarAdminTopicsCells, {
					cell: 'actions',
					row: row.original,
					onDelete
				}),
			enableSorting: false
		}
	];
}
