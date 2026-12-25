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
	import type { GrammarTopicSummary } from '../../domain/entities/grammar.entity';
	import {
		CircleExclamationPoint as AlertCircle,
		ArrowLeft,
		ArrowRight,
		BookText,
		CircleCheck as CheckCircle2,
		Layers,
		LoaderCircle,
		Search
	} from '@lucide/svelte';

	interface Props {
		topics: GrammarTopicSummary[];
		activeLevels?: string[];
		selectedLevel: string | null;
		initialSearch: string;
		loadError?: string | null;
	}

	let {
		topics: initialTopics,
		activeLevels = [],
		selectedLevel,
		initialSearch,
		loadError = null
	}: Props = $props();

	const srsSummaryContext = tryGetSrsSummaryContext();

	let searchInput = $derived(initialSearch);
	let topics = $derived(initialTopics);
	let enrollingTopicId = $state<string | null>(null);
	let enrollError = $state<string | null>(null);
	let enrollNotice = $state<string | null>(null);

	function navigateWithParams(updates: { level?: string; search?: string }) {
		const url = new URL(page.url);
		if (updates.level !== undefined) {
			url.searchParams.set('level', updates.level);
		}
		if (updates.search !== undefined) {
			const trimmed = updates.search.trim();
			if (trimmed) url.searchParams.set('search', trimmed);
			else url.searchParams.delete('search');
		}
		void goto(`${resolve('/bunpou')}${url.search}` as ResolvedPathname, {
			keepFocus: true,
			noScroll: true
		});
	}

	function handleSearchSubmit(event: SubmitEvent) {
		event.preventDefault();
		navigateWithParams({ level: selectedLevel ?? undefined, search: searchInput });
	}

	async function handleEnrollTopic(topic: GrammarTopicSummary) {
		if (enrollingTopicId) return;
		enrollingTopicId = topic.id;
		enrollError = null;
		enrollNotice = null;

		try {
			const status = await enrollSrsUseCase.exec({
				source_type: 'grammar_topic',
				source_id: topic.id
			});
			topics = topics.map((entry) =>
				entry.id === topic.id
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
			enrollNotice = `Topik “${topic.title}” berhasil didaftarkan ke antrean SRS (${status.total_cards} pola).`;
			void srsSummaryContext?.refresh();
		} catch (cause) {
			enrollError =
				cause instanceof HttpError
					? cause.message
					: 'Gagal mendaftarkan topik tata bahasa ke SRS. Silakan coba lagi.';
		} finally {
			enrollingTopicId = null;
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
				Bunpou - Tata Bahasa
			</h1>
			<p class="max-w-2xl text-sm text-pretty text-muted-foreground sm:text-base">
				Kuasai pola kalimat bahasa Jepang berdasarkan level JLPT lengkap dengan rumus koneksi,
				contoh ber-furigana, latihan susun kalimat &amp; soal ★, serta review SRS.
			</p>
		</div>

		<Button href={resolve('/review')} variant="outline" class="gap-2 self-start sm:self-auto">
			<Layers class="size-4" aria-hidden="true" />
			Buka Review SRS
			<ArrowRight class="size-4" aria-hidden="true" />
		</Button>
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
						onclick={() => {
							enrollError = null;
							enrollNotice = null;
							navigateWithParams({ level, search: searchInput });
						}}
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
						aria-label="Cari bab tata bahasa"
						placeholder="Cari bab tata bahasa..."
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
							navigateWithParams({ level: selectedLevel ?? undefined, search: '' });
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
				<BookText class="size-6" aria-hidden="true" />
			</div>
			<h2 class="text-base font-semibold">Belum ada level JLPT aktif</h2>
			<p class="mt-2 max-w-md text-sm text-muted-foreground">
				Materi Bunpou belum tersedia karena belum ada level JLPT yang diaktifkan.
			</p>
		</div>
	{:else if topics.length > 0}
		<div class="grid grid-cols-1 gap-5 lg:grid-cols-2">
			{#each topics as topic (topic.id)}
				<Card.Root class="flex flex-col justify-between">
					<Card.Content class="flex flex-col gap-4 pt-6">
						<div class="flex items-start justify-between gap-3">
							<div class="space-y-1">
								<div class="flex flex-wrap items-center gap-2">
									<Badge variant="default" class="text-xs font-bold">{topic.level}</Badge>
									<span class="text-xs font-medium text-muted-foreground tabular-nums">
										{topic.point_count} pola kalimat
									</span>
								</div>
								<h2 class="text-xl font-bold tracking-tight text-foreground">{topic.title}</h2>
							</div>

							{#if topic.enrolled}
								<Badge
									variant="outline"
									class="shrink-0 gap-1 border-emerald-200 bg-emerald-50 text-xs font-semibold text-emerald-700 dark:border-emerald-900 dark:bg-emerald-950/40 dark:text-emerald-300"
								>
									<CheckCircle2 class="size-3.5" />
									Terdaftar SRS
								</Badge>
							{/if}
						</div>

						{#if topic.description}
							<p class="text-sm leading-relaxed text-muted-foreground">{topic.description}</p>
						{/if}

						{#if topic.enrolled}
							<div class="grid grid-cols-4 gap-2 rounded-xl border bg-muted/30 p-3 text-center text-xs">
								<div>
									<p class="text-muted-foreground">Jatuh Tempo</p>
									<p class="mt-0.5 text-sm font-bold text-primary-ink tabular-nums">{topic.due_cards}</p>
								</div>
								<div>
									<p class="text-muted-foreground">Baru</p>
									<p class="mt-0.5 text-sm font-bold tabular-nums">{topic.new_cards}</p>
								</div>
								<div>
									<p class="text-muted-foreground">Belajar</p>
									<p class="mt-0.5 text-sm font-bold tabular-nums">
										{topic.learning_cards + topic.review_cards}
									</p>
								</div>
								<div>
									<p class="text-muted-foreground">Dikuasai</p>
									<p class="mt-0.5 text-sm font-bold text-emerald-600 tabular-nums dark:text-emerald-400">
										{topic.mastered_cards}
									</p>
								</div>
							</div>
						{/if}
					</Card.Content>

					<Card.Footer class="flex flex-wrap items-center justify-between gap-2 border-t border-border/50 py-4">
						{#if topic.enrolled}
							<Button href={resolve('/review')} variant="outline" size="sm" class="gap-1.5">
								<Layers class="size-4" />
								Review SRS
							</Button>
						{:else}
							<Button
								type="button"
								variant="outline"
								size="sm"
								disabled={enrollingTopicId === topic.id || topic.point_count === 0}
								onclick={() => void handleEnrollTopic(topic)}
								class="gap-1.5"
							>
								{#if enrollingTopicId === topic.id}
									<LoaderCircle class="size-4 animate-spin" />
									Mendaftarkan...
								{:else}
									<Layers class="size-4" />
									Daftar ke SRS
								{/if}
							</Button>
						{/if}

						<Button
							href={resolve('/(protected)/bunpou/topics/[id]', { id: topic.id })}
							class="gap-2"
						>
							Pelajari Bab
							<ArrowRight class="size-4" />
						</Button>
					</Card.Footer>
				</Card.Root>
			{/each}
		</div>
	{:else}
		<div
			class="flex flex-col items-center rounded-2xl border border-dashed bg-card px-6 py-14 text-center"
			role="status"
		>
			<div
				class="mb-4 flex size-12 items-center justify-center rounded-2xl bg-muted text-muted-foreground"
			>
				<BookText class="size-6" aria-hidden="true" />
			</div>
			<h2 class="text-base font-semibold">
				{initialSearch
					? 'Bab tata bahasa tidak ditemukan'
					: `Belum ada bab Bunpou terpublikasi di level ${selectedLevel}`}
			</h2>
			<p class="mt-2 max-w-md text-sm text-muted-foreground">
				{initialSearch
					? 'Coba kata kunci lain atau hapus pencarian untuk melihat semua bab.'
					: 'Bab tata bahasa untuk level ini akan segera hadir.'}
			</p>
		</div>
	{/if}
</div>
