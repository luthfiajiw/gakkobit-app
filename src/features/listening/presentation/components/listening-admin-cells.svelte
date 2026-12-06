<script lang="ts">
	import { resolve } from '$app/paths';
	import { Badge } from '$lib/components/ui/badge/index.js';
	import { Button } from '$lib/components/ui/button/index.js';
	import {
		getListeningItemTypeMeta,
		type AdminListeningSetSummary
	} from '../../domain/entities/listening.entity';
	import { Pencil, Trash2 } from 'lucide-svelte';

	interface Props {
		cell: 'title' | 'level' | 'type' | 'items' | 'order' | 'status' | 'actions' | 'actions-header';
		row?: AdminListeningSetSummary;
		onDelete?: (item: AdminListeningSetSummary) => void;
	}

	let { cell, row, onDelete }: Props = $props();
</script>

{#if cell === 'title' && row}
	<div class="max-w-xs space-y-0.5">
		<p class="truncate font-semibold text-foreground">{row.title}</p>
		{#if row.description}
			<p class="truncate text-xs text-muted-foreground">{row.description}</p>
		{/if}
	</div>
{:else if cell === 'level' && row}
	<Badge variant="default" class="text-xs font-bold">{row.level}</Badge>
{:else if cell === 'type' && row}
	{@const meta = getListeningItemTypeMeta(row.item_type)}
	<Badge
		variant="outline"
		class="border-violet-200 bg-violet-50 text-xs font-medium text-violet-800 dark:border-violet-900 dark:bg-violet-950/40 dark:text-violet-300"
	>
		{meta.japaneseLabel} · {meta.shortLabel}
	</Badge>
{:else if cell === 'items' && row}
	<span class="text-xs font-medium tabular-nums">{row.item_count} soal</span>
{:else if cell === 'order' && row}
	<span class="font-mono text-xs tabular-nums">{row.order_index}</span>
{:else if cell === 'status' && row}
	{#if row.is_published}
		<Badge
			variant="outline"
			class="border-emerald-200 bg-emerald-50 text-xs font-semibold text-emerald-700 dark:border-emerald-900 dark:bg-emerald-950/40 dark:text-emerald-300"
		>
			Terpublikasi
		</Badge>
	{:else}
		<Badge variant="secondary" class="text-xs font-medium">Draft</Badge>
	{/if}
{:else if cell === 'actions-header'}
	<span class="block text-right">Aksi</span>
{:else if cell === 'actions' && row}
	<div class="flex justify-end gap-1.5">
		<Button
			href={resolve('/(protected)/admin/choukai/[id]', { id: row.id })}
			variant="outline"
			size="sm"
			class="h-8 gap-1.5 text-xs"
		>
			<Pencil class="size-3.5" aria-hidden="true" />
			Edit
		</Button>
		{#if onDelete}
			<Button
				type="button"
				variant="ghost"
				size="icon"
				class="size-8 text-destructive hover:bg-destructive/10"
				aria-label={`Hapus set choukai ${row.title}`}
				onclick={() => onDelete(row)}
			>
				<Trash2 class="size-3.5" aria-hidden="true" />
			</Button>
		{/if}
	</div>
{/if}
