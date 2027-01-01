<script lang="ts">
	import { EllipsisVertical as MoreVertical, Eye, History, Pencil, Trash as Trash2 } from '@lucide/svelte';
	import { Button } from '$lib/components/ui/button';
	import StatusBadge from '$lib/components/content-status-badge.svelte';
	import * as DropdownMenu from '$lib/components/ui/dropdown-menu';
	import type { QuestionAdminRecord } from '$features/question/domain/entities/question-admin.entity';

	type Props =
		| { cell: 'actions-header' }
		| { cell: 'skill' | 'status' | 'version'; row: QuestionAdminRecord }
		| { cell: 'title'; row: QuestionAdminRecord; onEdit: (set: QuestionAdminRecord) => void }
		| {
				cell: 'actions';
				row: QuestionAdminRecord;
				onEdit: (set: QuestionAdminRecord) => void;
				onDelete: (set: QuestionAdminRecord) => void;
				onHistory: (set: QuestionAdminRecord) => void;
				readOnly: boolean;
		  };

	let { ...props }: Props = $props();
</script>

{#if props.cell === 'actions-header'}
	<div class="text-right text-sm">Aksi</div>
{:else if props.cell === 'title'}
	{@const { row, onEdit } = props}
	<button
		type="button"
		class="group flex w-full items-center gap-3 text-left transition-colors"
		onclick={() => onEdit(row)}
	>
		<div class="min-w-0 flex-1">
			<span class="block truncate text-sm font-semibold text-foreground group-hover:text-primary-ink">
				{row.title}
			</span>
		</div>
	</button>
{:else if props.cell === 'skill'}
	<span class="text-sm font-medium text-muted-foreground capitalize">
		{props.row.skill === 'writing'
			? 'Writing'
			: props.row.skill === 'reading'
				? 'Reading'
				: 'Gabungan'}
	</span>
{:else if props.cell === 'status'}
	{#if props.row.is_historical}
		<span class="text-sm text-muted-foreground">Versi lama</span>
	{:else}
		<div class="flex flex-col items-start gap-1">
			<StatusBadge item={props.row} />
			{#if props.row.is_published && props.row.has_draft}
				<span class="text-xs text-muted-foreground">Ada perubahan draft</span>
			{/if}
		</div>
	{/if}
{:else if props.cell === 'version'}
	<span class="text-sm text-muted-foreground">
		v{props.row.version ?? 1}
	</span>
{:else if props.cell === 'actions'}
	{@const { row, onEdit, onDelete, onHistory, readOnly } = props}
	{@const viewOnly = readOnly || row.is_historical || Boolean(row.archived_at)}
	<div class="flex items-center justify-end">
		<DropdownMenu.Root>
			<DropdownMenu.Trigger>
				{#snippet child({ props: triggerProps })}
					<Button
						variant="outline"
						size="icon-sm"
						aria-label={`Aksi question set ${props.row.title}`}
						{...triggerProps}
					>
						<MoreVertical />
					</Button>
				{/snippet}
			</DropdownMenu.Trigger>
			<DropdownMenu.Content align="end" class="w-44">
				<DropdownMenu.Item
					aria-label={`${viewOnly ? 'Lihat' : 'Edit'} question set ${row.title}`}
					onclick={() => onEdit(row)}
				>
					{#if viewOnly}<Eye /> Lihat{:else}<Pencil /> Edit{/if}
				</DropdownMenu.Item>
				{#if (row.version ?? 1) > 1 && row.lineage_id}
					<DropdownMenu.Item
						aria-label={`Riwayat versi ${row.title}`}
						onclick={() => onHistory(row)}
					>
						<History /> Riwayat versi
					</DropdownMenu.Item>
				{/if}
				{#if !readOnly && !row.is_historical}
					<DropdownMenu.Separator />
					<DropdownMenu.Item
						variant="destructive"
						aria-label={`Hapus question set ${row.title}`}
						onclick={() => onDelete(row)}
					>
						<Trash2 /> Hapus
					</DropdownMenu.Item>
				{/if}
			</DropdownMenu.Content>
		</DropdownMenu.Root>
	</div>
{/if}
