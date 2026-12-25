<script lang="ts">
	import { resolve } from '$app/paths';
	import { Badge } from '$lib/components/ui/badge/index.js';
	import { Button } from '$lib/components/ui/button/index.js';
	import type { AdminGrammarPointSummary } from '../../domain/entities/grammar.entity';
	import { Pencil, Trash as Trash2 } from '@lucide/svelte';

	interface Props {
		cell: 'pattern' | 'topic' | 'level' | 'examples' | 'status' | 'actions' | 'actions-header';
		row?: AdminGrammarPointSummary;
		onDelete?: (point: AdminGrammarPointSummary) => void;
	}

	let { cell, row, onDelete }: Props = $props();
</script>

{#if cell === 'pattern' && row}
	<div class="max-w-xs space-y-0.5">
		<p class="truncate font-bold text-foreground" lang="ja">{row.pattern}</p>
		<p class="truncate text-xs text-muted-foreground">{row.meaning_short}</p>
	</div>
{:else if cell === 'topic' && row}
	<span class="text-xs font-medium text-muted-foreground">{row.topic_title}</span>
{:else if cell === 'level' && row}
	<Badge variant="default" class="text-xs font-bold">{row.level}</Badge>
{:else if cell === 'examples' && row}
	<span class="text-xs tabular-nums">{row.example_count} contoh</span>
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
			href={resolve('/(protected)/admin/bunpou/points/[id]', { id: row.id })}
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
				aria-label={`Hapus pola ${row.pattern}`}
				onclick={() => onDelete(row)}
			>
				<Trash2 class="size-3.5" aria-hidden="true" />
			</Button>
		{/if}
	</div>
{/if}
