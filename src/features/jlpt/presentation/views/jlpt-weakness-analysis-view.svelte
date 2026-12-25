<script lang="ts">
	import { goto } from '$app/navigation';
	import { resolve } from '$app/paths';
	import type { Pathname } from '$app/types';
	import { SvelteSet, SvelteURLSearchParams } from 'svelte/reactivity';
	import { toast } from 'svelte-sonner';
	import { Badge } from '$lib/components/ui/badge/index.js';
	import { Button } from '$lib/components/ui/button/index.js';
	import * as Card from '$lib/components/ui/card/index.js';
	import {
	enrollSrsUseCase
} from '$dependencies/srs.dependency';
	import { JLPT_LEVELS, JLPT_SECTION_META } from '../../domain/entities/jlpt.entity';
	import type {
		WeaknessAnalysisData,
		WeaknessMaterialRecommendation,
		WeaknessMaterialType
	} from '../../domain/entities/jlpt-mistake.entity';
	import {
		buildMaterialHref,
		formatAccuracyPct,
		getAccuracyTone
	} from '../models/jlpt-mistake.model';
	import {
		TriangleExclamationPoint as AlertTriangle,
		ArrowUpRight,
		ChartColumn as BarChart3,
		BookBookmark as BookMarked,
		CircleCheck as CheckCircle2,
		Layers,
		CirclePlus as PlusCircle
	} from '@lucide/svelte';

	interface Props {
		analysis: WeaknessAnalysisData | null;
		selectedLevel: string;
		loadError: string | null;
	}

	let { analysis, selectedLevel, loadError }: Props = $props();

	let enrolledSourceKeys = new SvelteSet<string>();
	let enrollingKey = $state<string | null>(null);

	function sourceKey(rec: WeaknessMaterialRecommendation): string {
		return `${rec.srs_source_type}:${rec.srs_source_id}`;
	}

	function isEnrolled(rec: WeaknessMaterialRecommendation): boolean {
		return rec.srs_enrolled || enrolledSourceKeys.has(sourceKey(rec));
	}

	function materialTypeLabel(type: WeaknessMaterialType): string {
		if (type === 'grammar_point') return 'Bunpou';
		if (type === 'kanji') return 'Kanji';
		return 'Kotoba';
	}

	function selectLevel(level: string) {
		const params = new SvelteURLSearchParams();
		if (level && level !== 'all') {
			params.set('level', level);
		}
		const qs = params.toString();
		goto(resolve(`/jlpt/analysis${qs ? `?${qs}` : ''}` as Pathname), {
			keepFocus: true,
			noScroll: true
		});
	}

	async function handleEnrollSrs(rec: WeaknessMaterialRecommendation) {
		const key = sourceKey(rec);
		if (!rec.srs_source_id || isEnrolled(rec) || enrollingKey === key) return;
		enrollingKey = key;
		try {
			await enrollSrsUseCase.exec({
				source_type: rec.srs_source_type,
				source_id: rec.srs_source_id
			});
			enrolledSourceKeys.add(key);
			toast.success(`"${rec.srs_source_title || rec.title}" berhasil didaftarkan ke SRS.`);
		} catch (cause) {
			toast.error(cause instanceof Error ? cause.message : 'Gagal mendaftarkan materi ke SRS.');
		} finally {
			enrollingKey = null;
		}
	}

	const threshold = $derived(analysis?.min_answers_threshold ?? 5);
</script>

<div class="mx-auto flex max-w-6xl flex-col gap-6 px-4 py-6 sm:px-6 sm:py-8 lg:px-8">
	<section class="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
		<div class="space-y-1.5">
			<div
				class="inline-flex items-center gap-1.5 text-xs font-semibold tracking-wide text-primary-ink uppercase"
			>
				<BarChart3 class="size-4" aria-hidden="true" />
				Persiapan JLPT
			</div>
			<h1 class="text-2xl font-bold tracking-tight text-foreground sm:text-3xl">
				Analisis Kelemahan
			</h1>
			<p class="max-w-2xl text-sm text-muted-foreground">
				Pantau akurasi per tipe mondai resmi JLPT (tampil sebagai analisis jika minimal
				<strong>{threshold} jawaban</strong>
				) dan daftarkan materi lemah langsung ke SRS.
			</p>
		</div>

		<Button
			variant="outline"
			href={resolve('/jlpt/mistakes')}
			class="gap-1.5 self-start sm:self-auto"
		>
			<BookMarked class="size-4" />
			Buka Bank Soal Salah
		</Button>
	</section>

	<!-- Level Filter -->
	<div class="flex flex-wrap items-center gap-2" role="tablist" aria-label="Filter level analisis">
		<Button
			type="button"
			size="sm"
			variant={selectedLevel === 'all' ? 'default' : 'outline'}
			onclick={() => selectLevel('all')}
		>
			Semua Level
		</Button>
		{#each JLPT_LEVELS as lv (lv)}
			<Button
				type="button"
				size="sm"
				variant={selectedLevel === lv ? 'default' : 'outline'}
				onclick={() => selectLevel(lv)}
			>
				JLPT {lv}
			</Button>
		{/each}
	</div>

	{#if loadError}
		<div
			class="rounded-xl border border-destructive/40 bg-destructive/10 p-4 text-sm text-destructive"
		>
			{loadError}
		</div>
	{:else if !analysis || analysis.total_logged_answers === 0}
		<Card.Root class="border-dashed">
			<Card.Content class="space-y-3 p-10 text-center">
				<BarChart3 class="mx-auto size-10 text-muted-foreground" />
				<p class="text-sm font-medium text-foreground">Belum ada data jawaban untuk dianalisis.</p>
				<p class="text-xs text-muted-foreground">
					Kerjakan Simulasi Mock JLPT, Choukai, atau latihan Bunpou ★ agar analisis kelemahan per
					tipe mondai muncul di sini.
				</p>
				<div class="pt-2">
					<Button href={resolve('/jlpt')}>Mulai Simulasi JLPT</Button>
				</div>
			</Card.Content>
		</Card.Root>
	{:else}
		<!-- Summary KPIs -->
		<div class="grid grid-cols-1 gap-4 sm:grid-cols-3">
			<Card.Root>
				<Card.Content class="p-5">
					<p class="text-xs font-medium text-muted-foreground">Total Jawaban Tercatat</p>
					<p class="mt-1 text-2xl font-bold text-foreground tabular-nums">
						{analysis.total_logged_answers}
					</p>
				</Card.Content>
			</Card.Root>
			<Card.Root>
				<Card.Content class="p-5">
					<p class="text-xs font-medium text-muted-foreground">Akurasi Keseluruhan</p>
					<p class="mt-1 text-2xl font-bold text-foreground tabular-nums">
						{formatAccuracyPct(analysis.overall_accuracy_pct)}
					</p>
				</Card.Content>
			</Card.Root>
			<Card.Root>
				<Card.Content class="p-5">
					<p class="text-xs font-medium text-muted-foreground">
						Tipe Mondai Teranalisis (≥ {threshold} soal)
					</p>
					<p class="mt-1 text-2xl font-bold text-foreground tabular-nums">
						{analysis.weakest_mondai.length}
					</p>
				</Card.Content>
			</Card.Root>
		</div>

		<!-- Weakest Mondai Ranking -->
		<Card.Root>
			<Card.Header>
				<Card.Title class="flex items-center gap-2 text-base">
					<AlertTriangle class="size-4 text-amber-600" />
					Prioritas Kelemahan (Urutan Akurasi Terendah, ≥ {threshold} Jawaban)
				</Card.Title>
			</Card.Header>
			<Card.Content>
				{#if analysis.weakest_mondai.length === 0}
					<p class="rounded-lg bg-muted/30 p-4 text-xs text-muted-foreground">
						Belum ada tipe mondai yang mencapai minimal {threshold} jawaban. Lanjutkan latihan untuk membuka
						peringkat kelemahan.
					</p>
				{:else}
					<div class="space-y-3">
						{#each analysis.weakest_mondai as item (item.mondai_type)}
							{@const tone = getAccuracyTone(item.accuracy_pct)}
							<div class="space-y-1.5 rounded-xl border border-border bg-card p-3.5">
								<div class="flex flex-wrap items-center justify-between gap-2">
									<div>
										<span class="text-sm font-semibold text-foreground">{item.label}</span>
										<span class="ml-1.5 text-xs text-muted-foreground">({item.japanese_name})</span>
									</div>
									<div class="flex items-center gap-2">
										<span class="text-xs text-muted-foreground tabular-nums">
											{item.correct_answers}/{item.total_answers} benar
										</span>
										<Badge
											variant={tone === 'weak' ? 'destructive' : 'secondary'}
											class="tabular-nums"
										>
											{formatAccuracyPct(item.accuracy_pct)}
										</Badge>
									</div>
								</div>
								<div class="h-2 w-full overflow-hidden rounded-full bg-muted">
									<div
										class="h-full transition-all {tone === 'weak'
											? 'bg-rose-500'
											: tone === 'moderate'
												? 'bg-amber-500'
												: 'bg-emerald-500'}"
										style:width={`${Math.min(100, Math.round(item.accuracy_pct))}%`}
									></div>
								</div>
							</div>
						{/each}
					</div>
				{/if}
			</Card.Content>
		</Card.Root>

		<!-- Recommended Materials + Enroll to SRS -->
		<Card.Root>
			<Card.Header>
				<Card.Title class="flex items-center gap-2 text-base">
					<Layers class="size-4 text-primary-ink" />
					Rekomendasi Materi & Enroll ke SRS
				</Card.Title>
				<p class="text-xs text-muted-foreground">
					Materi yang tertaut pada soal-soal yang sering Anda jawab salah.
				</p>
			</Card.Header>
			<Card.Content>
				{#if analysis.recommendations.length === 0}
					<p class="rounded-lg bg-muted/30 p-4 text-xs text-muted-foreground">
						Belum ada rekomendasi materi tertaut dari kesalahan Anda saat ini.
					</p>
				{:else}
					<div class="grid grid-cols-1 gap-3 md:grid-cols-2">
						{#each analysis.recommendations as rec (`${rec.material_type}:${rec.material_id}`)}
							{@const enrolled = isEnrolled(rec)}
							{@const key = sourceKey(rec)}
							<div
								class="flex flex-col justify-between gap-3 rounded-xl border border-border bg-card p-4"
							>
								<div class="space-y-1.5">
									<div class="flex flex-wrap items-center gap-1.5">
										<Badge variant="outline" class="text-[11px]">
											{materialTypeLabel(rec.material_type)}
										</Badge>
										{#if rec.level}
											<Badge variant="secondary" class="text-[11px] font-bold">{rec.level}</Badge>
										{/if}
										<span class="text-xs text-rose-600 dark:text-rose-400">
											{rec.wrong_count}× salah
										</span>
									</div>
									<h3 class="text-base font-bold text-foreground">{rec.title}</h3>
									{#if rec.subtitle}
										<p class="text-xs text-muted-foreground">{rec.subtitle}</p>
									{/if}
									{#if rec.srs_source_title}
										<p class="text-[11px] text-muted-foreground">
											Dek SRS: {rec.srs_source_title}
										</p>
									{/if}
								</div>

								<div
									class="flex flex-wrap items-center justify-between gap-2 border-t border-border/50 pt-3"
								>
									<Button
										size="sm"
										variant="ghost"
										href={resolve(buildMaterialHref(rec) as Pathname)}
										class="h-8 gap-1 px-2 text-xs"
									>
										Pelajari Materi
										<ArrowUpRight class="size-3.5" />
									</Button>

									{#if rec.srs_source_id}
										{#if enrolled}
											<Badge
												variant="outline"
												class="gap-1 border-emerald-300 bg-emerald-50 text-xs text-emerald-800 dark:border-emerald-800 dark:bg-emerald-950/40 dark:text-emerald-300"
											>
												<CheckCircle2 class="size-3.5" />
												Terdaftar di SRS
											</Badge>
										{:else}
											<Button
												size="sm"
												variant="default"
												class="h-8 gap-1.5 text-xs"
												disabled={enrollingKey === key}
												onclick={() => void handleEnrollSrs(rec)}
											>
												<PlusCircle class="size-3.5" />
												{enrollingKey === key ? 'Mendaftarkan...' : 'Enroll ke SRS'}
											</Button>
										{/if}
									{/if}
								</div>
							</div>
						{/each}
					</div>
				{/if}
			</Card.Content>
		</Card.Root>

		<!-- Full Per-Section Mondai Breakdown -->
		<section class="space-y-4">
			<h2 class="text-lg font-bold text-foreground">Rincian per Bagian & Tipe Mondai</h2>
			<div class="grid grid-cols-1 gap-4 lg:grid-cols-2">
				{#each analysis.sections as group (group.section)}
					<Card.Root>
						<Card.Header class="pb-3">
							<Card.Title class="text-sm font-bold">
								{JLPT_SECTION_META[group.section]?.label ?? group.section}
							</Card.Title>
						</Card.Header>
						<Card.Content class="space-y-3">
							{#each group.mondai as m (m.mondai_type)}
								<div class="space-y-1">
									<div class="flex items-center justify-between gap-2 text-xs">
										<span class="font-medium text-foreground">
											{m.label}
											<span class="text-muted-foreground">({m.japanese_name})</span>
										</span>
										{#if m.sufficient_data}
											<span class="font-semibold text-foreground tabular-nums">
												{formatAccuracyPct(m.accuracy_pct)} ({m.correct_answers}/{m.total_answers})
											</span>
										{:else}
											<span class="text-muted-foreground tabular-nums">
												{m.total_answers}/{threshold} jawaban (belum cukup data)
											</span>
										{/if}
									</div>
									{#if m.sufficient_data}
										{@const tone = getAccuracyTone(m.accuracy_pct)}
										<div class="h-1.5 w-full overflow-hidden rounded-full bg-muted">
											<div
												class="h-full {tone === 'weak'
													? 'bg-rose-500'
													: tone === 'moderate'
														? 'bg-amber-500'
														: 'bg-emerald-500'}"
												style:width={`${Math.min(100, Math.round(m.accuracy_pct))}%`}
											></div>
										</div>
									{:else}
										<div class="h-1.5 w-full overflow-hidden rounded-full bg-muted">
											<div
												class="h-full bg-muted-foreground/40"
												style:width={`${Math.min(100, Math.round((m.total_answers / threshold) * 100))}%`}
											></div>
										</div>
									{/if}
								</div>
							{/each}
						</Card.Content>
					</Card.Root>
				{/each}
			</div>
		</section>
	{/if}
</div>
