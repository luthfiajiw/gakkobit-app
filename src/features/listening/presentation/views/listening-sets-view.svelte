<script lang="ts">
	import { goto } from '$app/navigation';
	import { resolve } from '$app/paths';
	import type { ResolvedPathname } from '$app/types';
	import { page } from '$app/state';
	import { Badge } from '$lib/components/ui/badge/index.js';
	import { Button } from '$lib/components/ui/button/index.js';
	import * as Card from '$lib/components/ui/card/index.js';
	import { Input } from '$lib/components/ui/input/index.js';
	import type { PaginationMeta } from '$lib/models/pagination.model';
	import {
		getListeningItemTypeMeta,
		LISTENING_ITEM_TYPES,
		type ListeningItemType,
		type StudentListeningSetSummary
	} from '../../domain/entities/listening.entity';
	import { formatListeningScore } from '../models/listening-player.model';
	import {
		AlertCircle,
		ArrowLeft,
		ArrowRight,
		CheckCircle2,
		ChevronLeft,
		ChevronRight,
		Headphones,
		ListChecks,
		Search,
		Trophy
	} from 'lucide-svelte';

	interface Props {
		items: StudentListeningSetSummary[];
		meta: PaginationMeta;
		activeLevels?: string[];
		selectedLevel: string;
		selectedType: ListeningItemType | 'all';
		initialSearch: string;
		loadError?: string | null;
	}

	let {
		items,
		meta,
		activeLevels = [],
		selectedLevel,
		selectedType,
		initialSearch,
		loadError = null
	}: Props = $props();

	let searchInput = $derived(initialSearch);

	function navigateWithParams(updates: {
		level?: string;
		type?: string;
		search?: string;
		page?: number;
	}) {
		const url = new URL(page.url);
		if (updates.level !== undefined) {
			if (updates.level === 'all') url.searchParams.delete('level');
			else url.searchParams.set('level', updates.level);
		}
		if (updates.type !== undefined) {
			if (updates.type === 'all') url.searchParams.delete('type');
			else url.searchParams.set('type', updates.type);
		}
		if (updates.search !== undefined) {
			const trimmed = updates.search.trim();
			if (trimmed) url.searchParams.set('search', trimmed);
			else url.searchParams.delete('search');
		}
		if (updates.page !== undefined && updates.page > 1) {
			url.searchParams.set('page', String(updates.page));
		} else {
			url.searchParams.delete('page');
		}
		void goto(`${resolve('/choukai')}${url.search}` as ResolvedPathname, {
			keepFocus: true,
			noScroll: true
		});
	}

	function handleSearchSubmit(event: SubmitEvent) {
		event.preventDefault();
		navigateWithParams({
			level: selectedLevel,
			type: selectedType,
			search: searchInput,
			page: 1
		});
	}
</script>

<div class="mx-auto flex flex-col gap-6 px-4 py-6 sm:px-6 sm:py-8 lg:px-8">
	<section class="flex flex-col gap-1.5">
		<Button
			variant="outline"
			size="icon"
			href={resolve('/belajar')}
			aria-label="Kembali ke halaman Belajar"
			class="mb-1"
		>
			<ArrowLeft />
		</Button>
		<h1
			class="text-2xl leading-snug font-bold tracking-tight text-balance text-foreground sm:text-3xl lg:text-4xl"
		>
			Choukai - Menyimak
		</h1>
		<p class="max-w-2xl text-sm text-pretty text-muted-foreground sm:text-base">
			Latih kemampuan menyimak bahasa Jepang untuk 6 tipe soal JLPT dalam mode latihan (ulang bebas
			&amp; kecepatan 0.75x/1x) maupun mode simulasi ujian (putar 1x).
		</p>
	</section>

	{#if activeLevels.length > 0}
		<div class="flex flex-col gap-3">
			<div class="flex flex-col justify-between gap-3 md:flex-row md:items-center">
				<div class="flex flex-wrap gap-2" role="group" aria-label="Filter level JLPT">
					<Button
						type="button"
						variant={selectedLevel === 'all' ? 'default' : 'outline'}
						size="sm"
						aria-pressed={selectedLevel === 'all'}
						onclick={() => navigateWithParams({ level: 'all', page: 1 })}
					>
						Semua Level
					</Button>
					{#each activeLevels as level (level)}
						<Button
							type="button"
							variant={selectedLevel === level ? 'default' : 'outline'}
							size="sm"
							class="min-w-12"
							aria-pressed={selectedLevel === level}
							onclick={() => navigateWithParams({ level, page: 1 })}
						>
							{level}
						</Button>
					{/each}
				</div>

				<form onsubmit={handleSearchSubmit} class="flex items-center gap-2">
					<div class="relative w-full sm:w-64">
						<Search
							class="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground"
							aria-hidden="true"
						/>
						<Input
							type="search"
							bind:value={searchInput}
							aria-label="Cari set choukai"
							placeholder="Cari judul set choukai..."
							class="h-10 bg-card pl-9"
						/>
					</div>
					<Button type="submit" variant="outline" class="h-10 shrink-0">Cari</Button>
				</form>
			</div>

			<div class="flex flex-wrap gap-1.5" role="group" aria-label="Filter tipe soal choukai">
				<Button
					type="button"
					size="sm"
					variant={selectedType === 'all' ? 'secondary' : 'ghost'}
					class="h-8 text-xs"
					aria-pressed={selectedType === 'all'}
					onclick={() => navigateWithParams({ type: 'all', page: 1 })}
				>
					Semua Tipe
				</Button>
				{#each LISTENING_ITEM_TYPES as type (type)}
					{@const typeMeta = getListeningItemTypeMeta(type)}
					<Button
						type="button"
						size="sm"
						variant={selectedType === type ? 'secondary' : 'ghost'}
						class="h-8 text-xs"
						aria-pressed={selectedType === type}
						onclick={() => navigateWithParams({ type, page: 1 })}
					>
						<span>{typeMeta.japaneseLabel}</span>
						<span class="hidden text-muted-foreground sm:inline">· {typeMeta.shortLabel}</span>
					</Button>
				{/each}
			</div>
		</div>
	{/if}

	{#if loadError}
		<div
			class="flex items-start gap-3 rounded-xl border border-destructive/40 bg-destructive/5 p-4 text-sm text-destructive"
			role="alert"
		>
			<AlertCircle class="mt-0.5 size-4 shrink-0" aria-hidden="true" />
			<span>{loadError}</span>
		</div>
	{/if}

	{#if activeLevels.length === 0}
		<Card.Root class="border-dashed">
			<Card.Content class="flex flex-col items-center gap-3 py-12 text-center" role="status">
				<span
					class="inline-flex size-12 items-center justify-center rounded-2xl bg-violet-50 text-violet-700 dark:bg-violet-950/50 dark:text-violet-300"
				>
					<Headphones class="size-6" aria-hidden="true" />
				</span>
				<div class="space-y-1">
					<p class="text-base font-semibold text-foreground">Belum ada level JLPT aktif</p>
					<p class="max-w-md text-sm text-muted-foreground">
						Materi Choukai belum tersedia karena belum ada level JLPT yang diaktifkan.
					</p>
				</div>
			</Card.Content>
		</Card.Root>
	{:else if items.length === 0}
		<Card.Root class="border-dashed">
			<Card.Content class="flex flex-col items-center gap-3 py-12 text-center">
				<span
					class="inline-flex size-12 items-center justify-center rounded-2xl bg-violet-50 text-violet-700 dark:bg-violet-950/50 dark:text-violet-300"
				>
					<Headphones class="size-6" aria-hidden="true" />
				</span>
				<div class="space-y-1">
					<p class="text-base font-semibold text-foreground">Belum ada set choukai</p>
					<p class="max-w-md text-sm text-muted-foreground">
						Tidak ditemukan set menyimak yang sesuai dengan filter level, tipe soal, atau kata kunci
						pencarian saat ini.
					</p>
				</div>
				{#if selectedLevel !== 'all' || selectedType !== 'all' || initialSearch}
					<Button
						type="button"
						variant="outline"
						onclick={() => navigateWithParams({ level: 'all', type: 'all', search: '', page: 1 })}
					>
						Reset Filter
					</Button>
				{/if}
			</Card.Content>
		</Card.Root>
	{:else}
		<div class="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
			{#each items as item (item.id)}
				{@const typeMeta = getListeningItemTypeMeta(item.item_type)}
				<Card.Root
					class="group flex flex-col justify-between transition-all hover:border-primary/40 hover:shadow-md"
				>
					<Card.Header class="space-y-2.5">
						<div class="flex flex-wrap items-center justify-between gap-2">
							<div class="flex flex-wrap items-center gap-1.5">
								<Badge variant="outline" class="font-semibold">{item.level}</Badge>
								<Badge
									variant="secondary"
									class="border-violet-200 bg-violet-50 text-violet-800 dark:border-violet-900 dark:bg-violet-950/50 dark:text-violet-300"
								>
									{typeMeta.japaneseLabel} · {typeMeta.shortLabel}
								</Badge>
							</div>
							{#if item.completed_today}
								<Badge
									variant="outline"
									class="gap-1 border-emerald-200 bg-emerald-50 text-emerald-700 dark:border-emerald-900 dark:bg-emerald-950/50 dark:text-emerald-300"
								>
									<CheckCircle2 class="size-3" aria-hidden="true" />
									Selesai hari ini
								</Badge>
							{/if}
						</div>

						<Card.Title class="text-lg leading-snug font-bold text-foreground">
							{item.title}
						</Card.Title>
						{#if item.description}
							<Card.Description class="line-clamp-2 text-sm text-muted-foreground">
								{item.description}
							</Card.Description>
						{/if}
					</Card.Header>

					<Card.Content class="space-y-4">
						<div class="grid grid-cols-3 gap-2 rounded-xl bg-muted/40 p-2.5 text-center text-xs">
							<div class="flex flex-col items-center gap-0.5">
								<span class="text-muted-foreground">Soal</span>
								<span class="inline-flex items-center gap-1 font-semibold text-foreground tabular-nums">
									<ListChecks class="size-3.5 text-muted-foreground" aria-hidden="true" />
									{item.item_count}
								</span>
							</div>
							<div class="flex flex-col items-center gap-0.5">
								<span class="text-muted-foreground">Skor Terbaik</span>
								<span class="inline-flex items-center gap-1 font-semibold text-foreground tabular-nums">
									<Trophy class="size-3.5 text-amber-500" aria-hidden="true" />
									{formatListeningScore(item.best_score)}
								</span>
							</div>
							<div class="flex flex-col items-center gap-0.5">
								<span class="text-muted-foreground">Percobaan</span>
								<span class="font-semibold text-foreground tabular-nums">
									{item.attempts_count}x
								</span>
							</div>
						</div>

						<Button
							href={resolve('/(protected)/choukai/[id]', { id: item.id })}
							class="w-full justify-between"
						>
							<span>Buka Set Choukai</span>
							<ArrowRight
								class="size-4 transition-transform group-hover:translate-x-0.5"
								aria-hidden="true"
							/>
						</Button>
					</Card.Content>
				</Card.Root>
			{/each}
		</div>

		{#if meta.total_pages > 1}
			<nav
				class="flex items-center justify-between border-t border-border pt-4"
				aria-label="Navigasi halaman choukai"
			>
				<p class="text-xs text-muted-foreground tabular-nums">
					Halaman {meta.page} dari {meta.total_pages} ({meta.total} set)
				</p>
				<div class="flex items-center gap-2">
					<Button
						type="button"
						variant="outline"
						size="sm"
						disabled={meta.page <= 1}
						onclick={() => navigateWithParams({ page: meta.page - 1 })}
					>
						<ChevronLeft class="mr-1 size-4" aria-hidden="true" />
						Sebelumnya
					</Button>
					<Button
						type="button"
						variant="outline"
						size="sm"
						disabled={meta.page >= meta.total_pages}
						onclick={() => navigateWithParams({ page: meta.page + 1 })}
					>
						Berikutnya
						<ChevronRight class="ml-1 size-4" aria-hidden="true" />
					</Button>
				</div>
			</nav>
		{/if}
	{/if}
</div>
