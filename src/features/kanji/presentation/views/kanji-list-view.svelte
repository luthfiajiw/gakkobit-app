<script lang="ts">
	import { goto } from '$app/navigation';
	import { resolve } from '$app/paths';
	import type { ResolvedPathname } from '$app/types';
	import { page } from '$app/state';
	import {
	enrollSrsUseCase
} from '$dependencies/srs.dependency';
	import { tryGetSrsSummaryContext } from '$features/srs/presentation/contexts/srs-summary-context.svelte';
	import { Badge } from '$lib/components/ui/badge/index.js';
	import { Button } from '$lib/components/ui/button/index.js';
	import * as Card from '$lib/components/ui/card/index.js';
	import { Input } from '$lib/components/ui/input/index.js';
	import { HttpError } from '$lib/http/http-error';
	import type { PaginationMeta } from '$lib/models/pagination.model';
	import type { KanjiSet, KanjiSummary } from '../../domain/entities/kanji.entity';
	import KanjiLicenseAttribution from '../components/kanji-license-attribution.svelte';
	import {
		CircleExclamationPoint as AlertCircle,
		ArrowLeft,
		ArrowRight,
		BookOpen,
		CircleCheck as CheckCircle2,
		ChevronLeft,
		ChevronRight,
		Layers,
		LoaderCircle,
		PenTool,
		Search,
		Sparkles
	} from '@lucide/svelte';

	interface Props {
		items: KanjiSummary[];
		meta: PaginationMeta;
		sets: KanjiSet[];
		activeLevels?: string[];
		selectedLevel: string | null;
		initialSearch: string;
		loadError?: string | null;
	}

	let {
		items,
		meta,
		sets: initialSets,
		activeLevels = [],
		selectedLevel,
		initialSearch,
		loadError = null
	}: Props = $props();

	const srsSummaryContext = tryGetSrsSummaryContext();

	let activeTab = $state<'kanji' | 'sets'>('kanji');
	let searchInput = $derived(initialSearch);
	let sets = $derived(initialSets);
	let enrollingSetId = $state<string | null>(null);
	let enrollError = $state<string | null>(null);
	let enrollNotice = $state<string | null>(null);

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
		void goto(`${resolve('/kanji')}${url.search}` as ResolvedPathname, {
			keepFocus: true,
			noScroll: true
		});
	}

	function handleSelectLevel(level: string) {
		enrollError = null;
		enrollNotice = null;
		navigateWithParams({ level, search: searchInput, page: 1 });
	}

	function handleSearchSubmit(event: SubmitEvent) {
		event.preventDefault();
		navigateWithParams({ level: selectedLevel ?? undefined, search: searchInput, page: 1 });
	}

	function handleClearSearch() {
		searchInput = '';
		navigateWithParams({ level: selectedLevel ?? undefined, search: '', page: 1 });
	}

	async function handleEnrollSet(targetSet: KanjiSet) {
		if (enrollingSetId) return;
		enrollingSetId = targetSet.set_id;
		enrollError = null;
		enrollNotice = null;

		try {
			const status = await enrollSrsUseCase.exec({
				source_type: 'kanji_set',
				source_id: targetSet.set_id
			});
			sets = sets.map((entry) =>
				entry.set_id === targetSet.set_id
					? {
							...entry,
							enrolled: status.enrolled,
							enrolled_at: status.enrolled_at,
							total_cards: status.total_cards,
							new_cards: status.new_cards,
							learning_cards: status.learning_cards,
							review_cards: status.review_cards,
							mastered_cards: status.mastered_cards,
							due_cards: status.due_cards
						}
					: entry
			);
			enrollNotice = `${targetSet.title} berhasil didaftarkan ke antrean SRS (${status.total_cards} kartu).`;
			void srsSummaryContext?.refresh();
		} catch (cause) {
			enrollError =
				cause instanceof HttpError
					? cause.message
					: 'Gagal mendaftarkan set kanji ke SRS. Silakan coba lagi.';
		} finally {
			enrollingSetId = null;
		}
	}
</script>

<div class="mx-auto flex flex-col gap-6 px-4 py-6 sm:px-6 sm:py-8 lg:px-8">
	<section class="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
		<div class="flex flex-col gap-1.5">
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
				Kanji
			</h1>
			<p class="max-w-2xl text-sm text-pretty text-muted-foreground sm:text-base">
				Pelajari arti, bacaan on/kun, animasi urutan goresan, latihan menulis langsung di kanvas,
				serta daftarkan set kanji ke review SRS harian Anda.
			</p>
		</div>

		<Button href={resolve('/review')} variant="outline" class="gap-2 self-start sm:self-auto">
			<Layers class="size-4" aria-hidden="true" />
			Buka Review SRS
			<ArrowRight class="size-4" aria-hidden="true" />
		</Button>
	</section>

	<!-- Level Filter + View Switcher -->
	{#if activeLevels.length > 0}
		<div class="flex flex-col justify-between gap-3 md:flex-row md:items-center">
			<div class="flex flex-wrap gap-2" role="group" aria-label="Filter level JLPT">
				{#each activeLevels as level (level)}
					<Button
						type="button"
						variant={selectedLevel === level ? 'default' : 'outline'}
						class="min-w-14"
						aria-pressed={selectedLevel === level}
						onclick={() => handleSelectLevel(level)}
					>
						{level}
					</Button>
				{/each}
			</div>

			<div
				class="inline-flex rounded-xl border bg-card p-1"
				role="tablist"
				aria-label="Tampilan kanji"
			>
				<button
					type="button"
					role="tab"
					aria-selected={activeTab === 'kanji'}
					onclick={() => (activeTab = 'kanji')}
					class={`inline-flex items-center gap-1.5 rounded-lg px-3.5 py-1.5 text-sm font-medium transition-colors ${
						activeTab === 'kanji'
							? 'bg-primary text-primary-foreground shadow-xs'
							: 'text-muted-foreground hover:text-foreground'
					}`}
				>
					<BookOpen class="size-4" aria-hidden="true" />
					Daftar Kanji
				</button>
				<button
					type="button"
					role="tab"
					aria-selected={activeTab === 'sets'}
					onclick={() => (activeTab = 'sets')}
					class={`inline-flex items-center gap-1.5 rounded-lg px-3.5 py-1.5 text-sm font-medium transition-colors ${
						activeTab === 'sets'
							? 'bg-primary text-primary-foreground shadow-xs'
							: 'text-muted-foreground hover:text-foreground'
					}`}
				>
					<Layers class="size-4" aria-hidden="true" />
					Set SRS ({sets.length})
				</button>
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

	{#if enrollError}
		<div
			class="flex items-center gap-3 rounded-xl border border-destructive/20 bg-destructive/10 p-4 text-sm text-destructive"
			role="alert"
		>
			<AlertCircle class="size-5 shrink-0" aria-hidden="true" />
			<p>{enrollError}</p>
		</div>
	{/if}

	{#if enrollNotice}
		<div
			class="flex items-center gap-3 rounded-xl border border-emerald-200 bg-emerald-50 p-4 text-sm text-emerald-900 dark:border-emerald-900 dark:bg-emerald-950/40 dark:text-emerald-200"
			role="status"
		>
			<CheckCircle2 class="size-5 shrink-0" aria-hidden="true" />
			<p>{enrollNotice}</p>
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
				<PenTool class="size-6" aria-hidden="true" />
			</div>
			<h2 class="text-base font-semibold">Belum ada level JLPT aktif</h2>
			<p class="mt-2 max-w-md text-sm text-muted-foreground">
				Materi Kanji belum tersedia karena belum ada level JLPT yang diaktifkan.
			</p>
		</div>
	{:else if activeTab === 'kanji'}
		<section class="flex flex-col gap-5" aria-label="Daftar kanji">
			<form onsubmit={handleSearchSubmit} class="flex flex-col gap-2.5 sm:flex-row sm:items-center">
				<div class="relative flex-1 sm:max-w-md">
					<Search
						class="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground"
						aria-hidden="true"
					/>
					<Input
						type="search"
						bind:value={searchInput}
						aria-label="Cari kanji berdasarkan karakter, arti, atau bacaan"
						placeholder="Cari kanji, arti Indonesia, onyomi, atau kunyomi..."
						class="h-10 bg-card pl-9"
					/>
				</div>
				<div class="flex items-center gap-2">
					<Button type="submit" variant="secondary">Cari</Button>
					{#if initialSearch}
						<Button type="button" variant="outline" onclick={handleClearSearch}>Reset</Button>
					{/if}
				</div>
			</form>

			{#if items.length > 0}
				<div class="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
					{#each items as kanji (kanji.id)}
						<a
							href={resolve('/(protected)/kanji/[id]', { id: kanji.id })}
							class="block focus-visible:outline-none"
						>
							<Card.Root
								class="flex h-full flex-col justify-between"
							>
								<Card.Content class="flex flex-col gap-3">
									<div class="flex items-start justify-between gap-2">
										<span
											class="flex size-16 items-center justify-center rounded-2xl border border-amber-200/80 bg-amber-50/70 text-4xl font-bold text-foreground dark:border-amber-900/50 dark:bg-amber-950/30"
											lang="ja"
										>
											{kanji.character}
										</span>
										<div class="flex flex-col items-end gap-1">
											<Badge variant="default" class="text-[11px] font-bold">{kanji.level}</Badge>
											<span class="text-[11px] font-medium text-muted-foreground tabular-nums">
												{kanji.stroke_count} goresan
											</span>
										</div>
									</div>

									<div class="space-y-1">
										<h2 class="line-clamp-2 text-base font-bold text-foreground">
											{kanji.meanings_id.join(', ')}
										</h2>
										<div
											class="flex flex-wrap gap-x-2 gap-y-0.5 text-xs text-muted-foreground"
											lang="ja"
										>
											{#if kanji.onyomi.length > 0}
												<span>On: {kanji.onyomi.slice(0, 2).join('・')}</span>
											{/if}
											{#if kanji.kunyomi.length > 0}
												<span>Kun: {kanji.kunyomi.slice(0, 2).join('・')}</span>
											{/if}
										</div>
									</div>
								</Card.Content>
								<Card.Footer
									class="flex items-center justify-between border-t border-border/50 py-3 text-xs text-muted-foreground"
								>
									<span>
										{#if kanji.radical}
											Radikal <strong class="text-foreground" lang="ja">
												{kanji.radical.character}
											</strong>
										{:else}
											Urutan #{kanji.order_index}
										{/if}
									</span>
									<span class="inline-flex items-center gap-1 font-semibold text-primary-ink">
										Detail
										<ArrowRight class="size-3.5 transition-transform group-hover:translate-x-0.5" />
									</span>
								</Card.Footer>
							</Card.Root>
						</a>
					{/each}
				</div>

				{#if meta.total_pages > 1}
					<div class="flex items-center justify-between gap-3 pt-2">
						<p class="text-xs text-muted-foreground tabular-nums">
							Halaman {meta.page} dari {meta.total_pages} ({meta.total} kanji)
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
						<PenTool class="size-6" aria-hidden="true" />
					</div>
					<h2 class="text-base font-semibold">
						{initialSearch
							? 'Kanji tidak ditemukan'
							: `Belum ada kanji terpublikasi di level ${selectedLevel}`}
					</h2>
					<p class="mt-2 max-w-md text-sm text-muted-foreground">
						{initialSearch
							? 'Coba kata kunci lain atau hapus pencarian untuk melihat seluruh daftar kanji.'
							: 'Admin sedang mempublikasikan kanji secara bertahap untuk level ini.'}
					</p>
					{#if initialSearch}
						<Button type="button" variant="outline" class="mt-5" onclick={handleClearSearch}>
							Hapus pencarian
						</Button>
					{/if}
				</div>
			{/if}
		</section>
	{:else}
		<section class="flex flex-col gap-5" aria-label="Set SRS Kanji">
			{#if sets.length > 0}
				<div class="grid grid-cols-1 gap-5 lg:grid-cols-2">
					{#each sets as set (set.set_id)}
						<Card.Root class="flex flex-col justify-between">
							<Card.Content class="flex flex-col gap-4 pt-6">
								<div class="flex items-start justify-between gap-3">
									<div>
										<div class="flex flex-wrap items-center gap-2">
											<Badge variant="default" class="text-xs font-bold">{set.level}</Badge>
											<span class="text-xs font-medium text-muted-foreground">
												{set.kanji_count} kanji
											</span>
										</div>
										<h2 class="mt-1.5 text-lg font-bold text-foreground">{set.title}</h2>
									</div>

									{#if set.enrolled}
										<Badge
											variant="outline"
											class="gap-1 border-emerald-200 bg-emerald-50 text-xs font-semibold text-emerald-700 dark:border-emerald-900 dark:bg-emerald-950/40 dark:text-emerald-300"
										>
											<CheckCircle2 class="size-3.5" />
											Terdaftar SRS
										</Badge>
									{:else}
										<Badge variant="secondary" class="gap-1 text-xs font-medium">
											<Sparkles class="size-3" />
											Siap Didaftarkan
										</Badge>
									{/if}
								</div>

								{#if set.kanji_preview.length > 0}
									<div class="flex flex-wrap gap-1.5" aria-label={`Pratinjau kanji ${set.title}`}>
										{#each set.kanji_preview as preview (preview.id)}
											<a
												href={resolve('/(protected)/kanji/[id]', { id: preview.id })}
												title={`${preview.character} — ${preview.meanings_id.join(', ')}`}
												class="inline-flex size-9 items-center justify-center rounded-lg border bg-muted/40 text-base font-bold text-foreground transition-colors hover:border-primary/50 hover:bg-primary/10"
												lang="ja"
											>
												{preview.character}
											</a>
										{/each}
									</div>
								{/if}

								{#if set.enrolled}
									<div
										class="grid grid-cols-4 gap-2 rounded-xl border bg-muted/30 p-3 text-center text-xs"
									>
										<div>
											<p class="text-muted-foreground">Jatuh Tempo</p>
											<p class="mt-0.5 text-sm font-bold text-primary-ink tabular-nums">
												{set.due_cards}
											</p>
										</div>
										<div>
											<p class="text-muted-foreground">Baru</p>
											<p class="mt-0.5 text-sm font-bold tabular-nums">{set.new_cards}</p>
										</div>
										<div>
											<p class="text-muted-foreground">Belajar</p>
											<p class="mt-0.5 text-sm font-bold tabular-nums">
												{set.learning_cards + set.review_cards}
											</p>
										</div>
										<div>
											<p class="text-muted-foreground">Dikuasai</p>
											<p
												class="mt-0.5 text-sm font-bold text-emerald-600 tabular-nums dark:text-emerald-400"
											>
												{set.mastered_cards}
											</p>
										</div>
									</div>
								{/if}
							</Card.Content>

							<Card.Footer
								class="flex items-center justify-end gap-2 border-t border-border/50 py-4"
							>
								{#if set.enrolled}
									<Button href={resolve('/review')} class="gap-2">
										<Layers class="size-4" />
										Mulai Review
										<ArrowRight class="size-4" />
									</Button>
								{:else}
									<Button
										type="button"
										disabled={enrollingSetId === set.set_id}
										onclick={() => void handleEnrollSet(set)}
										class="gap-2"
									>
										{#if enrollingSetId === set.set_id}
											<LoaderCircle class="size-4 animate-spin" />
											Mendaftarkan...
										{:else}
											<Layers class="size-4" />
											Daftar Set ke SRS
										{/if}
									</Button>
								{/if}
							</Card.Footer>
						</Card.Root>
					{/each}
				</div>
			{:else}
				<div
					class="flex flex-col items-center rounded-2xl border border-dashed bg-card px-6 py-14 text-center"
					role="status"
				>
					<Layers class="mb-3 size-8 text-muted-foreground" aria-hidden="true" />
					<h2 class="text-base font-semibold">Belum ada set SRS di level {selectedLevel}</h2>
					<p class="mt-1.5 max-w-md text-sm text-muted-foreground">
						Set otomatis berisikan 20 kanji akan muncul begitu kanji level {selectedLevel} dipublikasikan.
					</p>
				</div>
			{/if}
		</section>
	{/if}

	<KanjiLicenseAttribution />
</div>
