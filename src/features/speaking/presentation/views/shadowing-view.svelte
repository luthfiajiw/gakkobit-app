<script lang="ts">
	import PracticeBackLink from '$features/belajar/presentation/components/practice-back-link.svelte';
	import LearningPageHeader from '$lib/components/learning-page-header.svelte';
	import { goto } from '$app/navigation';
	import { resolve } from '$app/paths';
	import type { ResolvedPathname } from '$app/types';
	import { page } from '$app/state';
	import { Badge } from '$lib/components/ui/badge/index.js';
	import { Button } from '$lib/components/ui/button/index.js';
	import * as Card from '$lib/components/ui/card/index.js';
	import type { PaginationMeta } from '$lib/models/pagination.model';
	import {
		SPEAKING_SOURCE_LABELS,
		type RecordSpeakingResultData,
		type ShadowingItem,
		type SpeakingQuotaInfo
	} from '../../domain/entities/speaking.entity';
	import PronunciationPracticePanel from '../components/pronunciation-practice-panel.svelte';
	import {
		formatSpeakingScore,
		scoreBadgeTone,
		SPEAKING_SOURCE_FILTER_OPTIONS,
		type SpeakingSourceFilter
	} from '../models/shadowing-practice.model';
	import {
		CircleExclamationPoint as AlertCircle,
		ChevronDown,
		ChevronLeft,
		ChevronRight,
		ChevronUp,
		Gauge,
		Mic,
		Trophy
	} from '@lucide/svelte';

	interface Props {
		items: ShadowingItem[];
		meta: PaginationMeta;
		quota: SpeakingQuotaInfo | null;
		activeLevels?: string[];
		selectedLevel: string;
		selectedSource: SpeakingSourceFilter;
		loadError?: string | null;
	}

	let {
		items: initialItems,
		meta,
		quota: initialQuota,
		activeLevels = [],
		selectedLevel,
		selectedSource,
		loadError = null
	}: Props = $props();

	let quota = $derived(initialQuota);
	let itemScores = $state<Record<string, { best: number; attempts: number }>>({});
	let expandedKey = $state<string | null>(null);

	function navigateWithParams(updates: { level?: string; source?: string; page?: number }) {
		const url = new URL(page.url);
		if (updates.level !== undefined) {
			if (updates.level === 'all') url.searchParams.delete('level');
			else url.searchParams.set('level', updates.level);
		}
		if (updates.source !== undefined) {
			if (updates.source === 'all') url.searchParams.delete('source');
			else url.searchParams.set('source', updates.source);
		}
		if (updates.page !== undefined && updates.page > 1) {
			url.searchParams.set('page', String(updates.page));
		} else {
			url.searchParams.delete('page');
		}
		void goto(`${resolve('/(protected)/shadowing')}${url.search}` as ResolvedPathname, {
			keepFocus: true,
			noScroll: true
		});
	}

	function handleResultRecorded(itemKey: string, data: RecordSpeakingResultData) {
		quota = data.quota;
		itemScores = {
			...itemScores,
			[itemKey]: {
				best: data.best_overall_score,
				attempts: data.attempts_count
			}
		};
	}

	function displayBestScore(item: ShadowingItem): number | null {
		return itemScores[item.item_key]?.best ?? item.best_overall_score;
	}

	function displayAttemptsCount(item: ShadowingItem): number {
		return itemScores[item.item_key]?.attempts ?? item.attempts_count;
	}
</script>

<div class="mx-auto flex flex-col gap-6 p-4 pb-6 sm:p-6 sm:pb-8">
	<PracticeBackLink />
	<LearningPageHeader title="Shadowing &amp; Pelafalan">
		Latih pengucapan bahasa Jepang dari kosakata Kotoba, contoh kalimat Bunpou, paragraf Dokkai,
		hingga dialog Choukai dengan penilaian akurasi per kata dan perbandingan audio asli.
		{#snippet aside()}
			{#if quota}
				<div
					class="flex items-center shrink-0 gap-2.5 self-start rounded-xl border border-border bg-card px-3.5 py-2.5 text-xs shadow-xs @2xl:self-auto"
					data-speaking-quota-badge
				>
					<Gauge class="size-4 text-primary-ink" aria-hidden="true" />
					<div>
						<p class="font-semibold text-foreground tabular-nums">
							Kuota Harian: {quota.used_today}/{quota.daily_limit}
						</p>
						<p class="text-muted-foreground tabular-nums">
							Sisa {quota.remaining} sesi · maks. {quota.max_duration_seconds}s/rekaman
						</p>
					</div>
				</div>
			{/if}
		{/snippet}
	</LearningPageHeader>

	<!-- Filters -->
	{#if activeLevels.length > 0}
		<div class="flex flex-col gap-3">
			<div class="flex flex-wrap gap-2" role="group" aria-label="Filter level JLPT">
				<Button
					type="button"
					size="sm"
					variant={selectedLevel === 'all' ? 'default' : 'outline'}
					aria-pressed={selectedLevel === 'all'}
					onclick={() => navigateWithParams({ level: 'all', page: 1 })}
				>
					Semua Level
				</Button>
				{#each activeLevels as level (level)}
					<Button
						type="button"
						size="sm"
						variant={selectedLevel === level ? 'default' : 'outline'}
						class="min-w-12"
						aria-pressed={selectedLevel === level}
						onclick={() => navigateWithParams({ level, page: 1 })}
					>
						{level}
					</Button>
				{/each}
			</div>

			<div class="flex flex-wrap gap-1.5" role="group" aria-label="Filter modul sumber">
				{#each SPEAKING_SOURCE_FILTER_OPTIONS as opt (opt.value)}
					<Button
						type="button"
						size="sm"
						variant={selectedSource === opt.value ? 'secondary' : 'ghost'}
						class="h-8 text-xs"
						aria-pressed={selectedSource === opt.value}
						onclick={() => navigateWithParams({ source: opt.value, page: 1 })}
					>
						{opt.label}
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
		<Card.Root>
			<Card.Content class="flex flex-col items-center gap-3 text-center" role="status">
				<span
					class="inline-flex size-12 items-center justify-center rounded-2xl bg-rose-50 text-rose-700 dark:bg-rose-950/50 dark:text-rose-300"
				>
					<Mic class="size-6" aria-hidden="true" />
				</span>
				<div class="space-y-1">
					<p class="text-base font-semibold text-foreground">Belum ada level JLPT aktif</p>
					<p class="max-w-md text-sm text-muted-foreground">
						Latihan shadowing belum tersedia karena belum ada level JLPT yang diaktifkan.
					</p>
				</div>
			</Card.Content>
		</Card.Root>
	{:else if initialItems.length === 0}
		<Card.Root>
			<Card.Content class="flex flex-col items-center gap-3 text-center">
				<span
					class="inline-flex size-12 items-center justify-center rounded-2xl bg-rose-50 text-rose-700 dark:bg-rose-950/50 dark:text-rose-300"
				>
					<Mic class="size-6" aria-hidden="true" />
				</span>
				<div class="space-y-1">
					<p class="text-base font-semibold text-foreground">Belum ada kalimat shadowing</p>
					<p class="max-w-md text-sm text-muted-foreground">
						Tidak ditemukan kalimat latihan untuk filter level dan sumber yang dipilih saat ini.
					</p>
				</div>
				{#if selectedLevel !== 'all' || selectedSource !== 'all'}
					<Button
						type="button"
						variant="outline"
						onclick={() => navigateWithParams({ level: 'all', source: 'all', page: 1 })}
					>
						Reset Filter
					</Button>
				{/if}
			</Card.Content>
		</Card.Root>
	{:else}
		<div class="flex flex-col gap-4">
			{#each initialItems as item (`${item.source_type}:${item.item_key}`)}
				{@const compositeKey = `${item.source_type}:${item.item_key}`}
				{@const isExpanded = expandedKey === compositeKey}
				{@const bestScore = displayBestScore(item)}
				{@const attempts = displayAttemptsCount(item)}
				<Card.Root>
					<Card.Content>
						<div class="flex flex-col justify-between gap-4 sm:flex-row sm:items-start">
							<div class="min-w-0 flex-1 space-y-2">
								<div class="flex flex-wrap items-center gap-2">
									<Badge variant="outline" class="font-semibold">{item.level}</Badge>
									<Badge variant="secondary">
										{SPEAKING_SOURCE_LABELS[item.source_type]}
									</Badge>
									<span class="truncate text-xs text-muted-foreground">{item.context_title}</span>
								</div>

								<Card.Title lang="ja">
									{#if item.furigana && item.furigana.length > 0}
										{#each item.furigana as part, idx (idx)}
											{#if part.reading}
												<ruby>
													{part.text}<rt class="text-[11px] font-medium text-muted-foreground"
														>{part.reading}</rt
													>
												</ruby>
											{:else}
												{part.text}
											{/if}
										{/each}
									{:else}
										{item.japanese}
									{/if}
								</Card.Title>

								{#if item.reading && (!item.furigana || item.furigana.length === 0)}
									<p class="text-xs text-muted-foreground" lang="ja">{item.reading}</p>
								{/if}

								{#if item.translation_id}
									<Card.Description>{item.translation_id}</Card.Description>
								{/if}
							</div>

							<div class="flex shrink-0 flex-wrap items-center gap-2.5 sm:flex-col sm:items-end">
								{#if bestScore !== null}
									<Badge variant="outline" class={`gap-1 tabular-nums ${scoreBadgeTone(bestScore)}`}>
										<Trophy class="size-3" aria-hidden="true" />
										Terbaik {formatSpeakingScore(bestScore)} ({attempts}x)
									</Badge>
								{:else}
									<span class="text-xs text-muted-foreground">Belum dilatih</span>
								{/if}

								<Button
									type="button"
									size="sm"
									variant={isExpanded ? 'secondary' : 'default'}
									class="gap-1.5"
									aria-expanded={isExpanded}
									data-toggle-shadowing-item={compositeKey}
									onclick={() => (expandedKey = isExpanded ? null : compositeKey)}
								>
									<Mic class="size-4" aria-hidden="true" />
									<span>{isExpanded ? 'Tutup Latihan' : 'Latih Pelafalan'}</span>
									{#if isExpanded}
										<ChevronUp class="size-3.5" aria-hidden="true" />
									{:else}
										<ChevronDown class="size-3.5" aria-hidden="true" />
									{/if}
								</Button>
							</div>
						</div>
					</Card.Content>
					{#if isExpanded}
						<Card.Content>
							<PronunciationPracticePanel
								sourceType={item.source_type}
								itemKey={item.item_key}
								level={item.level}
								referenceText={item.japanese}
								furigana={item.furigana ?? []}
								translationId={item.translation_id}
								audioUrl={item.audio_url ?? ''}
								initialBestScore={bestScore}
								initialAttemptsCount={attempts}
								onResultRecorded={(data) => handleResultRecorded(item.item_key, data)}
							/>
						</Card.Content>
					{/if}
				</Card.Root>
			{/each}
		</div>

		{#if meta.total_pages > 1}
			<nav
				class="flex items-center justify-between border-t border-border pt-4"
				aria-label="Navigasi halaman shadowing"
			>
				<p class="text-xs text-muted-foreground tabular-nums">
					Halaman {meta.page} dari {meta.total_pages} ({meta.total} kalimat)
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
