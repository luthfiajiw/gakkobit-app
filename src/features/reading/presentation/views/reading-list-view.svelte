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
	import type { ReadingSummary } from '../../domain/entities/reading.entity';
	import {
		CircleExclamationPoint as AlertCircle,
		ArrowLeft,
		ArrowRight,
		BookOpenText,
		CircleCheck as CheckCircle2,
		ChevronLeft,
		ChevronRight,
		ClipboardCheck,
		FileText,
		Search,
		Sparkles
	} from '@lucide/svelte';

	interface Props {
		items: ReadingSummary[];
		meta: PaginationMeta;
		activeLevels?: string[];
		selectedLevel: string | null;
		initialSearch: string;
		loadError?: string | null;
	}

	let {
		items,
		meta,
		activeLevels = [],
		selectedLevel,
		initialSearch,
		loadError = null
	}: Props = $props();

	let searchInput = $derived(initialSearch);

	function navigateWithParams(updates: { level?: string; search?: string; page?: number }) {
		const url = new URL(page.url);
		if (updates.level !== undefined) {
			url.searchParams.set('level', updates.level);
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
		void goto(`${resolve('/dokkai')}${url.search}` as ResolvedPathname, {
			keepFocus: true,
			noScroll: true
		});
	}

	function handleSearchSubmit(event: SubmitEvent) {
		event.preventDefault();
		navigateWithParams({ level: selectedLevel ?? undefined, search: searchInput, page: 1 });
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
			Dokkai - Membaca
		</h1>
		<p class="max-w-2xl text-sm text-pretty text-muted-foreground sm:text-base">
			Latih pemahaman teks bahasa Jepang dengan furigana interaktif, popup arti kata, audio
			per kalimat maupun seluruh bacaan, terjemahan per paragraf, dan soal pemahaman.
		</p>
	</section>

	{#if activeLevels.length > 0}
		<div class="flex flex-col justify-between gap-3 md:flex-row md:items-center">
			<div class="flex flex-wrap gap-2" role="group" aria-label="Filter level JLPT">
				{#each activeLevels as level (level)}
					<Button
						type="button"
						variant={selectedLevel === level ? 'default' : 'outline'}
						class="min-w-14"
						aria-pressed={selectedLevel === level}
						onclick={() => navigateWithParams({ level, search: searchInput, page: 1 })}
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
						aria-label="Cari judul bacaan dokkai"
						placeholder="Cari judul bacaan..."
						class="h-10 bg-card pl-9"
					/>
				</div>
				<Button type="submit" variant="secondary">Cari</Button>
				{#if initialSearch}
					<Button
						type="button"
						variant="outline"
						onclick={() => {
							searchInput = '';
							navigateWithParams({
								level: selectedLevel ?? undefined,
								search: '',
								page: 1
							});
						}}
					>
						Reset
					</Button>
				{/if}
			</form>
		</div>
	{/if}

	{#if loadError}
		<div
			class="flex items-center gap-3 rounded-xl border border-destructive/20 bg-destructive/10 p-4 text-sm text-destructive"
			role="alert"
		>
			<AlertCircle class="size-5 shrink-0" aria-hidden="true" />
			<p>{loadError}</p>
		</div>
	{/if}

	{#if activeLevels.length === 0}
		<div
			class="flex flex-col items-center rounded-2xl border border-dashed bg-card px-6 py-14 text-center"
			role="status"
		>
			<div
				class="mb-4 flex size-12 items-center justify-center rounded-2xl bg-muted text-muted-foreground"
			>
				<BookOpenText class="size-6" aria-hidden="true" />
			</div>
			<h2 class="text-base font-semibold">Belum ada level JLPT aktif</h2>
			<p class="mt-2 max-w-md text-sm text-muted-foreground">
				Materi Dokkai belum tersedia karena belum ada level JLPT yang diaktifkan.
			</p>
		</div>
	{:else if items.length > 0}
		<div class="grid grid-cols-1 gap-5 md:grid-cols-2 xl:grid-cols-3">
			{#each items as item (item.id)}
				<Card.Root class="flex h-full flex-col justify-between">
					<Card.Content class="flex flex-col gap-3.5 pt-6">
						<div class="flex items-start justify-between gap-2">
							<Badge variant="default" class="text-xs font-bold">{item.level}</Badge>
							<div class="flex flex-wrap items-center gap-1.5">
								{#if item.completed_today}
									<Badge
										variant="outline"
										class="gap-1 border-emerald-200 bg-emerald-50 text-[11px] font-semibold text-emerald-700 dark:border-emerald-900 dark:bg-emerald-950/40 dark:text-emerald-300"
									>
										<Sparkles class="size-3" />
										Selesai Hari Ini
									</Badge>
								{:else if item.completed_ever}
									<Badge
										variant="outline"
										class="gap-1 border-sky-200 bg-sky-50 text-[11px] font-semibold text-sky-700 dark:border-sky-900 dark:bg-sky-950/40 dark:text-sky-300"
									>
										<CheckCircle2 class="size-3" />
										Pernah Dibaca
									</Badge>
								{/if}
							</div>
						</div>

						<h2 class="text-lg font-bold tracking-tight text-foreground">{item.title}</h2>

						<div class="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-muted-foreground tabular-nums">
							<span class="inline-flex items-center gap-1">
								<FileText class="size-3.5" aria-hidden="true" />
								{item.char_count} karakter · {item.paragraph_count} paragraf
							</span>
							<span class="inline-flex items-center gap-1">
								<ClipboardCheck class="size-3.5" aria-hidden="true" />
								{item.question_count} soal
							</span>
						</div>
					</Card.Content>

					<Card.Footer class="flex justify-end border-t border-border/50 py-4">
						<Button href={resolve('/(protected)/dokkai/[id]', { id: item.id })} class="gap-2">
							Mulai Membaca
							<ArrowRight class="size-4" />
						</Button>
					</Card.Footer>
				</Card.Root>
			{/each}
		</div>

		{#if meta.total_pages > 1}
			<div class="flex items-center justify-between gap-3 pt-2">
				<p class="text-xs text-muted-foreground tabular-nums">
					Halaman {meta.page} dari {meta.total_pages} ({meta.total} bacaan)
				</p>
				<div class="flex items-center gap-2">
					<Button
						type="button"
						variant="outline"
						size="sm"
						disabled={meta.page <= 1}
						onclick={() =>
							navigateWithParams({
								level: selectedLevel ?? undefined,
								search: initialSearch,
								page: meta.page - 1
							})}
					>
						<ChevronLeft class="size-4" />
						Sebelumnya
					</Button>
					<Button
						type="button"
						variant="outline"
						size="sm"
						disabled={meta.page >= meta.total_pages}
						onclick={() =>
							navigateWithParams({
								level: selectedLevel ?? undefined,
								search: initialSearch,
								page: meta.page + 1
							})}
					>
						Berikutnya
						<ChevronRight class="size-4" />
					</Button>
				</div>
			</div>
		{/if}
	{:else}
		<div
			class="flex flex-col items-center rounded-2xl border border-dashed bg-card px-6 py-14 text-center"
			role="status"
		>
			<div
				class="mb-4 flex size-12 items-center justify-center rounded-2xl bg-muted text-muted-foreground"
			>
				<BookOpenText class="size-6" aria-hidden="true" />
			</div>
			<h2 class="text-base font-semibold">
				{initialSearch
					? 'Bacaan tidak ditemukan'
					: `Belum ada bacaan Dokkai terpublikasi di level ${selectedLevel}`}
			</h2>
			<p class="mt-2 max-w-md text-sm text-muted-foreground">
				{initialSearch
					? 'Coba kata kunci lain atau hapus pencarian untuk melihat semua bacaan.'
					: 'Bacaan untuk level ini sedang disiapkan.'}
			</p>
		</div>
	{/if}
</div>
