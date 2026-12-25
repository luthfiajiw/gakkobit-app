<script lang="ts">
	import { resolve } from '$app/paths';
	import { Badge } from '$lib/components/ui/badge/index.js';
	import { Button } from '$lib/components/ui/button/index.js';
	import type { AdminKanjiSummary } from '../../domain/entities/kanji.entity';
	import { Pencil } from '@lucide/svelte';

	interface Props {
		cell: 'character' | 'level' | 'meanings' | 'readings' | 'status' | 'order' | 'actions' | 'actions-header';
		row?: AdminKanjiSummary;
	}

	let { cell, row }: Props = $props();
</script>

{#if cell === 'character' && row}
	<div class="flex items-center gap-3">
		<span
			class="flex size-10 shrink-0 items-center justify-center rounded-lg border bg-amber-50/70 text-xl font-bold text-foreground dark:bg-amber-950/30"
			lang="ja"
		>
			{row.character}
		</span>
		<div class="min-w-0 text-xs text-muted-foreground">
			<p class="font-medium text-foreground">{row.stroke_count} goresan</p>
			{#if row.radical}
				<p>
					Radikal <span lang="ja">{row.radical.character}</span>
					{row.radical.name_id ? `(${row.radical.name_id})` : ''}
				</p>
			{/if}
		</div>
	</div>
{:else if cell === 'level' && row}
	{#if row.level}
		<Badge variant="default" class="text-xs font-bold">{row.level}</Badge>
	{:else}
		<span class="text-xs text-muted-foreground">—</span>
	{/if}
{:else if cell === 'meanings' && row}
	<div class="max-w-xs space-y-0.5">
		{#if row.meanings_id.length > 0}
			<p class="truncate text-sm font-medium text-foreground">{row.meanings_id.join(', ')}</p>
		{:else}
			<p class="text-xs italic text-amber-700 dark:text-amber-300">Belum ada arti Indonesia</p>
		{/if}
		{#if row.meanings_en.length > 0}
			<p class="truncate text-xs text-muted-foreground">EN: {row.meanings_en.join(', ')}</p>
		{/if}
	</div>
{:else if cell === 'readings' && row}
	<div class="max-w-44 space-y-0.5 text-xs text-muted-foreground" lang="ja">
		{#if row.onyomi.length > 0}
			<p class="truncate">On: {row.onyomi.join('・')}</p>
		{/if}
		{#if row.kunyomi.length > 0}
			<p class="truncate">Kun: {row.kunyomi.join('・')}</p>
		{/if}
		{#if row.onyomi.length === 0 && row.kunyomi.length === 0}
			<span>—</span>
		{/if}
	</div>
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
	<div class="flex justify-end">
		<Button
			href={resolve('/(protected)/admin/kanji/[id]', { id: row.id })}
			variant="outline"
			size="sm"
			class="h-8 gap-1.5 text-xs"
		>
			<Pencil class="size-3.5" aria-hidden="true" />
			Edit
		</Button>
	</div>
{/if}
