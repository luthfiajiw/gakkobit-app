<script lang="ts">
	import { goto, invalidate } from '$app/navigation';
	import { resolve } from '$app/paths';
	import type { Pathname } from '$app/types';
	import { SvelteURLSearchParams } from 'svelte/reactivity';
	import { toast } from 'svelte-sonner';
	import { Badge } from '$lib/components/ui/badge/index.js';
	import { Button } from '$lib/components/ui/button/index.js';
	import * as Card from '$lib/components/ui/card/index.js';
	import * as Select from '$lib/components/ui/select';
	import type { PaginationMeta } from '$lib/models/pagination.model';
	import {
	archiveJlptMistakeUseCase,
	unarchiveJlptMistakeUseCase
} from '$dependencies/jlpt.dependency';
	import {
		JLPT_LEVELS,
		JLPT_MONDAI_META,
		JLPT_MONDAI_TYPES,
		JLPT_SECTION_META,
		JLPT_SECTIONS,
		getMondaiMeta,
		isJlptMondaiType
	} from '../../domain/entities/jlpt.entity';
	import {
		MISTAKE_SOURCE_LABELS,
		MISTAKE_SOURCE_TYPES,
		MISTAKE_STATUSES,
		MISTAKE_STATUS_LABELS,
		type MistakeCounts,
		type MistakeListItem,
		type MistakeStatus
	} from '../../domain/entities/jlpt-mistake.entity';
	import { formatAttemptDate } from '../models/jlpt-exam.model';
	import { formatMasteryProgress } from '../models/jlpt-mistake.model';
	import {
		Archive,
		ArchiveArrowUp as ArchiveRestore,
		ChartColumn as BarChart3,
		BookBookmark as BookMarked,
		CircleCheck as CheckCircle2,
		ChevronLeft,
		ChevronRight,
		Play,
		RotateCcw
	} from '@lucide/svelte';

	interface Props {
		counts: MistakeCounts;
		items: MistakeListItem[];
		meta: PaginationMeta;
		filters: {
			status: string;
			source_type: string;
			level: string;
			section: string;
			mondai_type: string;
		};
		loadError: string | null;
	}

	let { counts, items, meta, filters, loadError }: Props = $props();

	const all = '__all__';
	const sourceOptions = [
		{ value: all, label: 'Semua Sumber' },
		...MISTAKE_SOURCE_TYPES.map((value) => ({ value, label: MISTAKE_SOURCE_LABELS[value] }))
	];
	const levelOptions = [
		{ value: all, label: 'Semua Level' },
		...JLPT_LEVELS.map((value) => ({ value, label: `JLPT ${value}` }))
	];
	const sectionOptions = [
		{ value: all, label: 'Semua Bagian' },
		...JLPT_SECTIONS.map((value) => ({ value, label: JLPT_SECTION_META[value].label }))
	];

	let status = $state<string>('active');
	let sourceType = $state('');
	let level = $state('');
	let section = $state('');
	let mondaiType = $state('');
	let busyId = $state<string | null>(null);

	$effect(() => {
		status = filters.status || 'active';
		sourceType = filters.source_type;
		level = filters.level;
		section = filters.section;
		mondaiType = filters.mondai_type;
	});

	const mondaiOptions = $derived([
		{ value: all, label: 'Semua Tipe Mondai' },
		...JLPT_MONDAI_TYPES.filter((value) => !section || JLPT_MONDAI_META[value].section === section)
			.map((value) => ({ value, label: JLPT_MONDAI_META[value].label }))
	]);

	const reviewHref = $derived.by(() => {
		const params = new SvelteURLSearchParams();
		if (sourceType) params.set('source_type', sourceType);
		if (level) params.set('level', level);
		if (section) params.set('section', section);
		if (mondaiType) params.set('mondai_type', mondaiType);
		const qs = params.toString();
		return `/jlpt/mistakes/review${qs ? `?${qs}` : ''}` as Pathname;
	});

	function applyFilters(nextPage = 1, nextStatus = status) {
		const params = new SvelteURLSearchParams();
		if (nextStatus) params.set('status', nextStatus);
		if (sourceType) params.set('source_type', sourceType);
		if (level) params.set('level', level);
		if (section) params.set('section', section);
		if (mondaiType) params.set('mondai_type', mondaiType);
		if (nextPage > 1) params.set('page', String(nextPage));
		const qs = params.toString();
		goto(resolve(`/jlpt/mistakes${qs ? `?${qs}` : ''}` as Pathname), {
			keepFocus: true,
			noScroll: true
		});
	}

	async function handleArchiveToggle(item: MistakeListItem) {
		busyId = item.id;
		try {
			if (item.status === 'archived') {
				await unarchiveJlptMistakeUseCase.exec(item.id);
				toast.success('Soal dikembalikan ke daftar aktif.');
			} else {
				await archiveJlptMistakeUseCase.exec(item.id);
				toast.success('Soal diarsipkan.');
			}
			await invalidate('jlpt:mistakes');
		} catch (cause) {
			toast.error(cause instanceof Error ? cause.message : 'Gagal memperbarui status soal.');
		} finally {
			busyId = null;
		}
	}

	function getStatusCount(s: MistakeStatus): number {
		if (s === 'active') return counts.active;
		if (s === 'mastered') return counts.mastered;
		return counts.archived;
	}
</script>

<div class="mx-auto flex max-w-6xl flex-col gap-6 px-4 py-6 sm:px-6 sm:py-8 lg:px-8">
	<section class="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
		<div class="space-y-1.5">
			<div
				class="inline-flex items-center gap-1.5 text-xs font-semibold tracking-wide text-primary-ink uppercase"
			>
				<BookMarked class="size-4" aria-hidden="true" />
				Persiapan JLPT
			</div>
			<h1 class="text-2xl font-bold tracking-tight text-foreground sm:text-3xl">Bank Soal Salah</h1>
			<p class="max-w-2xl text-sm text-muted-foreground">
				Kumpulan soal yang pernah dijawab salah dari Mock JLPT, Choukai, Dokkai, Bunpou ★, dan kuis
				pelajaran. Jawab benar <strong>2× berturut-turut di hari berbeda</strong>
				untuk menguasainya.
			</p>
		</div>

		<div class="flex flex-wrap items-center gap-2">
			<Button variant="outline" href={resolve('/jlpt/analysis')} class="gap-1.5">
				<BarChart3 class="size-4" />
				Analisis Kelemahan
			</Button>
			<Button href={resolve(reviewHref)} disabled={counts.active === 0} class="gap-1.5">
				<Play class="size-4" />
				Mulai Review Kuis ({counts.active})
			</Button>
		</div>
	</section>

	<!-- Status Tabs -->
	<div class="flex flex-wrap gap-2" role="tablist" aria-label="Status bank soal salah">
		{#each MISTAKE_STATUSES as st (st)}
			<Button
				type="button"
				size="sm"
				variant={status === st ? 'default' : 'outline'}
				onclick={() => {
					status = st;
					applyFilters(1, st);
				}}
				class="gap-1.5"
			>
				{MISTAKE_STATUS_LABELS[st]}
				<Badge variant="secondary" class="px-1.5 py-0 text-[11px]">
					{getStatusCount(st)}
				</Badge>
			</Button>
		{/each}
	</div>

	<!-- Filters -->
	<Card.Root>
		<Card.Content class="space-y-4 pt-5">
			<div class="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
				<Select.Root
					type="single"
					items={sourceOptions}
					value={sourceType || all}
					onValueChange={(value) => {
						sourceType = value === all ? '' : value;
						applyFilters(1);
					}}
				>
					<Select.Trigger aria-label="Filter Sumber" class="h-9 w-full">
						<Select.Value />
					</Select.Trigger>
					<Select.Content>
						{#each sourceOptions as { value, label } (value)}
							<Select.Item {value} {label}>{label}</Select.Item>
						{/each}
					</Select.Content>
				</Select.Root>

				<Select.Root
					type="single"
					items={levelOptions}
					value={level || all}
					onValueChange={(value) => {
						level = value === all ? '' : value;
						applyFilters(1);
					}}
				>
					<Select.Trigger aria-label="Filter Level" class="h-9 w-full">
						<Select.Value />
					</Select.Trigger>
					<Select.Content>
						{#each levelOptions as { value, label } (value)}
							<Select.Item {value} {label}>{label}</Select.Item>
						{/each}
					</Select.Content>
				</Select.Root>

				<Select.Root
					type="single"
					items={sectionOptions}
					value={section || all}
					onValueChange={(value) => {
						section = value === all ? '' : value;
						mondaiType = '';
						applyFilters(1);
					}}
				>
					<Select.Trigger aria-label="Filter Bagian" class="h-9 w-full">
						<Select.Value />
					</Select.Trigger>
					<Select.Content>
						{#each sectionOptions as { value, label } (value)}
							<Select.Item {value} {label}>{label}</Select.Item>
						{/each}
					</Select.Content>
				</Select.Root>

				<Select.Root
					type="single"
					items={mondaiOptions}
					value={mondaiType || all}
					onValueChange={(value) => {
						mondaiType = value === all ? '' : value;
						applyFilters(1);
					}}
				>
					<Select.Trigger aria-label="Filter Tipe Mondai" class="h-9 w-full">
						<Select.Value />
					</Select.Trigger>
					<Select.Content>
						{#each mondaiOptions as { value, label } (value)}
							<Select.Item {value} {label}>{label}</Select.Item>
						{/each}
					</Select.Content>
				</Select.Root>
			</div>

			{#if loadError}
				<div
					class="rounded-xl border border-destructive/40 bg-destructive/10 p-4 text-sm text-destructive"
				>
					{loadError}
				</div>
			{:else if items.length === 0}
				<div
					class="rounded-xl border border-dashed border-border bg-muted/20 p-10 text-center text-sm text-muted-foreground"
				>
					{#if status === 'active'}
						Tidak ada soal salah aktif pada filter ini.
					{:else if status === 'mastered'}
						Belum ada soal yang berhasil dikuasai (2× benar di hari berbeda).
					{:else}
						Belum ada soal yang diarsipkan.
					{/if}
				</div>
			{:else}
				<div class="divide-y divide-border rounded-xl border border-border">
					{#each items as item (item.id)}
						{@const mondai = isJlptMondaiType(item.mondai_type)
							? getMondaiMeta(item.mondai_type)
							: null}
						<div class="flex flex-col justify-between gap-3 p-4 sm:flex-row sm:items-center">
							<div class="min-w-0 flex-1 space-y-1.5">
								<div class="flex flex-wrap items-center gap-1.5">
									<Badge variant="outline" class="text-[11px]">
										{MISTAKE_SOURCE_LABELS[item.source_type]}
									</Badge>
									{#if item.level}
										<Badge variant="secondary" class="text-[11px] font-bold">{item.level}</Badge>
									{/if}
									{#if mondai}
										<Badge variant="secondary" class="text-[11px]">{mondai.label}</Badge>
									{/if}
									<span class="text-xs text-muted-foreground">
										Salah {item.wrong_count}×
									</span>
								</div>

								<p class="line-clamp-2 text-sm font-medium text-foreground">
									{item.prompt_preview || item.source_title || 'Soal latihan'}
								</p>

								<div class="flex flex-wrap items-center gap-3 text-xs text-muted-foreground">
									<span
										class="inline-flex items-center gap-1 font-medium {item.status === 'mastered'
											? 'text-emerald-700 dark:text-emerald-300'
											: item.consecutive_correct_days === 1
												? 'text-amber-700 dark:text-amber-300'
												: 'text-muted-foreground'}"
									>
										{#if item.status === 'mastered'}
											<CheckCircle2 class="size-3.5" />
										{:else}
											<RotateCcw class="size-3.5" />
										{/if}
										{formatMasteryProgress(item.consecutive_correct_days, item.status)}
									</span>
									<span>Terakhir salah: {formatAttemptDate(item.last_wrong_at)}</span>
								</div>
							</div>

							<div class="flex shrink-0 items-center gap-2">
								{#if item.status !== 'mastered'}
									<Button
										size="sm"
										variant="outline"
										disabled={busyId === item.id}
										onclick={() => void handleArchiveToggle(item)}
										class="gap-1.5 text-xs"
									>
										{#if item.status === 'archived'}
											<ArchiveRestore class="size-3.5" />
											Pulihkan
										{:else}
											<Archive class="size-3.5" />
											Arsipkan
										{/if}
									</Button>
								{/if}
							</div>
						</div>
					{/each}
				</div>

				{#if meta.total_pages > 1}
					<div class="flex items-center justify-between pt-2 text-xs text-muted-foreground">
						<span>Halaman {meta.page} dari {meta.total_pages} ({meta.total} soal)</span>
						<div class="flex items-center gap-2">
							<Button
								size="sm"
								variant="outline"
								disabled={meta.page <= 1}
								onclick={() => applyFilters(meta.page - 1)}
							>
								<ChevronLeft class="size-4" />
								Sebelumnya
							</Button>
							<Button
								size="sm"
								variant="outline"
								disabled={meta.page >= meta.total_pages}
								onclick={() => applyFilters(meta.page + 1)}
							>
								Berikutnya
								<ChevronRight class="size-4" />
							</Button>
						</div>
					</div>
				{/if}
			{/if}
		</Card.Content>
	</Card.Root>
</div>
