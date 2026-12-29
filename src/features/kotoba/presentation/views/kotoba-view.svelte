<script lang="ts">
	import PracticeBackLink from '$features/belajar/presentation/components/practice-back-link.svelte';
	import LearningPageHeader from '$lib/components/learning-page-header.svelte';
	import { withPracticeCourse } from '$lib/navigation/practice-library';
	import { goto } from '$app/navigation';
	import { resolve } from '$app/paths';
	import type { ResolvedPathname } from '$app/types';
	import { page } from '$app/state';
	import { Button } from '$lib/components/ui/button/index.js';
	import * as DropdownMenu from '$lib/components/ui/dropdown-menu/index.js';
	import { Input } from '$lib/components/ui/input/index.js';
	import * as Pagination from '$lib/components/ui/pagination/index.js';
	import type { PaginationMeta } from '$lib/models/pagination.model';
	import {
		kotobaCategories,
		type KotobaCategory,
		type KotobaTopic
	} from '$features/kotoba/domain/entities/kotoba.entity';
	import KotobaTopicCard from '../components/kotoba-topic-card.svelte';
	import { saveKotobaListSearch } from '../models/kotoba-navigation.model';
	import {
		CircleExclamationPoint as AlertCircle,
		ArrowDownWideNarrow,
		ArrowRight,
		ChevronDown,
		Languages,
		Layers,
		Search
	} from '@lucide/svelte';

	type KotobaSort = 'newest' | 'title' | 'vocabulary';

	interface Props {
		topics: KotobaTopic[];
		meta: PaginationMeta;
		activeLevels?: string[];
		selectedLevel: string | null;
		selectedCategory: KotobaCategory | 'all';
		selectedSort: KotobaSort;
		initialSearch: string;
		loadError?: string | null;
	}

	let {
		topics,
		meta,
		activeLevels = [],
		selectedLevel,
		selectedCategory,
		selectedSort,
		initialSearch,
		loadError = null
	}: Props = $props();

	let searchInput = $derived(initialSearch);

	$effect(() => {
		saveKotobaListSearch(page.url.search);
	});

	const sortOptions: { value: KotobaSort; label: string }[] = [
		{ value: 'newest', label: 'Terbaru' },
		{ value: 'title', label: 'Nama A–Z' },
		{ value: 'vocabulary', label: 'Kotoba terbanyak' }
	];
	const sortLabel = $derived(
		sortOptions.find((option) => option.value === selectedSort)?.label ?? 'Terbaru'
	);

	function navigateWithParams(updates: {
		level?: string;
		category?: string;
		sort?: string;
		search?: string;
		page?: number;
	}) {
		const url = new URL(page.url);
		if (updates.level !== undefined) {
			url.searchParams.set('level', updates.level);
		}
		if (updates.category !== undefined) {
			if (updates.category === 'all') url.searchParams.delete('category');
			else url.searchParams.set('category', updates.category);
		}
		if (updates.sort !== undefined) {
			if (updates.sort === 'newest') url.searchParams.delete('sort');
			else url.searchParams.set('sort', updates.sort);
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
		void goto(`${resolve('/kotoba')}${url.search}` as ResolvedPathname, {
			keepFocus: true,
			noScroll: true
		});
	}

	function handleSearchSubmit(event: SubmitEvent) {
		event.preventDefault();
		navigateWithParams({ level: selectedLevel ?? undefined, search: searchInput, page: 1 });
	}

	function handleClearFilters() {
		searchInput = '';
		navigateWithParams({
			level: selectedLevel ?? undefined,
			category: 'all',
			search: '',
			page: 1
		});
	}
</script>

<div class="mx-auto flex flex-col gap-6 p-4 pb-6 sm:p-6 sm:pb-8">
	<PracticeBackLink />
	<LearningPageHeader title="Kotoba - Kosakata">
		Pelajari kosakata bahasa Jepang berdasarkan level JLPT dan topik pembelajaran lengkap dengan
		furigana, contoh kalimat, audio, serta review SRS.
		{#snippet aside()}
			<Button href={withPracticeCourse(resolve('/review'))} variant="outline" class="gap-2 self-start @2xl:self-auto">
				<Layers class="size-4" aria-hidden="true" />
				Buka Review SRS
				<ArrowRight class="size-4" aria-hidden="true" />
			</Button>
		{/snippet}
	</LearningPageHeader>

	{#if activeLevels.length > 0}
		<div class="flex flex-col gap-3">
			<div class="flex flex-col justify-between gap-3 lg:flex-row lg:items-center">
				<div class="flex flex-wrap gap-2" role="group" aria-label="Filter level JLPT">
					{#each activeLevels as level (level)}
						<Button
							type="button"
							size="sm"
							variant={selectedLevel === level ? 'default' : 'outline'}
							class="min-w-12"
							aria-pressed={selectedLevel === level}
							onclick={() => navigateWithParams({ level, search: searchInput, page: 1 })}
						>
							{level}
						</Button>
					{/each}
				</div>

				<div class="flex flex-col gap-2.5 sm:flex-row sm:items-center">
					<DropdownMenu.Root>
						<DropdownMenu.Trigger>
							{#snippet child({ props })}
								<Button
									variant="outline"
									data-flat
									class="h-10 self-start border-border text-xs sm:self-center sm:text-sm"
									{...props}
								>
									<ArrowDownWideNarrow class="size-4" aria-hidden="true" />
									Urutkan: {sortLabel}
									<ChevronDown class="size-3.5" aria-hidden="true" />
								</Button>
							{/snippet}
						</DropdownMenu.Trigger>
						<DropdownMenu.Content align="end" class="w-48">
							<DropdownMenu.RadioGroup
								value={selectedSort}
								onValueChange={(value) => navigateWithParams({ sort: value, page: 1 })}
							>
								{#each sortOptions as option (option.value)}
									<DropdownMenu.RadioItem value={option.value}>
										{option.label}
									</DropdownMenu.RadioItem>
								{/each}
							</DropdownMenu.RadioGroup>
						</DropdownMenu.Content>
					</DropdownMenu.Root>

					<form onsubmit={handleSearchSubmit} class="flex items-center gap-2">
						<div class="relative w-full sm:w-64">
							<Search
								class="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground"
								aria-hidden="true"
							/>
							<Input
								type="search"
								bind:value={searchInput}
								aria-label="Cari topik kosakata"
								placeholder="Cari topik kosakata..."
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
			</div>

			<div class="flex flex-wrap gap-1.5" role="group" aria-label="Filter kategori topik">
				<Button
					type="button"
					size="sm"
					variant={selectedCategory === 'all' ? 'secondary' : 'ghost'}
					class="h-8 text-xs"
					aria-pressed={selectedCategory === 'all'}
					onclick={() => navigateWithParams({ category: 'all', page: 1 })}
				>
					Semua Kategori
				</Button>
				{#each kotobaCategories as category (category)}
					<Button
						type="button"
						size="sm"
						variant={selectedCategory === category ? 'secondary' : 'ghost'}
						class="h-8 text-xs"
						aria-pressed={selectedCategory === category}
						onclick={() => navigateWithParams({ category, page: 1 })}
					>
						{category}
					</Button>
				{/each}
			</div>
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
				<Languages class="size-6" aria-hidden="true" />
			</div>
			<h2 class="text-base font-semibold">Belum ada level JLPT aktif</h2>
			<p class="mt-2 max-w-md text-sm text-muted-foreground">
				Materi Kotoba belum tersedia karena belum ada level JLPT yang diaktifkan.
			</p>
		</div>
	{:else if topics.length > 0}
		<div class="grid grid-cols-1 gap-5 md:grid-cols-2 xl:grid-cols-3">
			{#each topics as topic (topic.id)}
				<KotobaTopicCard {topic} />
			{/each}
		</div>

		{#if meta.total_pages > 1}
			<div class="flex flex-col items-center justify-between gap-3 pt-2 sm:flex-row">
				<p class="text-xs text-muted-foreground tabular-nums">
					Halaman {meta.page} dari {meta.total_pages} ({meta.total} topik)
				</p>
				<div class="flex items-center">
					<Pagination.Root
						count={meta.total}
						perPage={meta.limit}
						page={meta.page}
						onPageChange={(nextPage) => navigateWithParams({ page: nextPage })}
						aria-label="Paginasi topik kotoba"
					>
						{#snippet children({ pages })}
							<Pagination.Content>
								<Pagination.Item>
									<Pagination.Previous />
								</Pagination.Item>
								{#each pages as p (p.key)}
									{#if p.type === 'ellipsis'}
										<Pagination.Item>
											<Pagination.Ellipsis />
										</Pagination.Item>
									{:else}
										<Pagination.Item>
											<Pagination.Link
												size="icon-xs"
												page={p}
												class="text-sm"
												isActive={meta.page === p.value}
											>
												{p.value}
											</Pagination.Link>
										</Pagination.Item>
									{/if}
								{/each}
								<Pagination.Item>
									<Pagination.Next />
								</Pagination.Item>
							</Pagination.Content>
						{/snippet}
					</Pagination.Root>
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
				{#if initialSearch}
					<Search class="size-6" aria-hidden="true" />
				{:else}
					<Languages class="size-6" aria-hidden="true" />
				{/if}
			</div>
			<h2 class="text-base font-semibold">
				{initialSearch || selectedCategory !== 'all'
					? 'Topik tidak ditemukan'
					: `Belum ada topik Kotoba terpublikasi di level ${selectedLevel}`}
			</h2>
			<p class="mt-2 max-w-md text-sm text-muted-foreground">
				{initialSearch || selectedCategory !== 'all'
					? 'Coba kata kunci atau filter kategori lain untuk melihat topik kosakata.'
					: 'Topik kosakata untuk level ini sedang disiapkan.'}
			</p>
			{#if initialSearch || selectedCategory !== 'all'}
				<Button type="button" variant="outline" class="mt-5" onclick={handleClearFilters}>
					Reset Filter
				</Button>
			{/if}
		</div>
	{/if}
</div>
