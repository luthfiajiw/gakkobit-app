<script lang="ts">
	import { resolve } from '$app/paths';
	import { Badge } from '$lib/components/ui/badge/index.js';
	import { Button } from '$lib/components/ui/button/index.js';
	import type { AdminReadingSummary } from '../../domain/entities/reading.entity';
	import { Pencil, Trash as Trash2 } from '@lucide/svelte';

	interface Props {
		cell: 'title' | 'level' | 'stats' | 'order' | 'status' | 'actions' | 'actions-header';
		row?: AdminReadingSummary;
		onDelete?: (item: AdminReadingSummary) => void;
	}

	let { cell, row, onDelete }: Props = $props();
</script>

{#if cell === 'title' && row}
	<div class="max-w-xs space-y-0.5">
		<p class="truncate font-semibold text-foreground">{row.title}</p>
		<p class="text-xs text-muted-foreground tabular-nums">
			{row.char_count} karakter · {row.paragraph_count} paragraf
		</p>
	</div>
{:else if cell === 'level' && row}
	<Badge variant="default" class="text-xs font-bold">{row.level}</Badge>
{:else if cell === 'stats' && row}
	<span class="text-xs font-medium tabular-nums">{row.question_count} soal</span>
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
			href={resolve('/(protected)/admin/dokkai/[id]', { id: row.id })}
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
				aria-label={`Hapus bacaan ${row.title}`}
				onclick={() => onDelete(row)}
			>
				<Trash2 class="size-3.5" aria-hidden="true" />
			</Button>
		{/if}
	</div>
{/if}
