<script lang="ts">
	import { goto } from '$app/navigation';
	import { resolve } from '$app/paths';
	import type { Pathname } from '$app/types';
	import { SvelteURLSearchParams } from 'svelte/reactivity';
	import { Badge } from '$lib/components/ui/badge/index.js';
	import { Button } from '$lib/components/ui/button/index.js';
	import * as Card from '$lib/components/ui/card/index.js';
	import type { PaginationMeta } from '$lib/models/pagination.model';
	import { JLPT_LEVELS, type JlptStudentPackageSummary } from '../../domain/entities/jlpt.entity';
	import { formatResumeWindowRemaining } from '../models/jlpt-exam.model';
	import {
		ArrowRight,
		Award,
		ChartColumn as BarChart3,
		BookBookmark as BookMarked,
		CircleCheck as CheckCircle2,
		Clock,
		Compass,
		Lock,
		Play,
		Sparkles,
		Timer
	} from '@lucide/svelte';

	interface Props {
		items: JlptStudentPackageSummary[];
		meta: PaginationMeta;
		selectedLevel: string;
		loadError: string | null;
	}

	let { items, meta, selectedLevel, loadError }: Props = $props();

	const inProgressPackage = $derived(
		items.find((pkg) => Boolean(pkg.in_progress_attempt_id)) ?? null
	);

	function selectLevel(level: string) {
		const params = new SvelteURLSearchParams();
		if (level && level !== 'all') {
			params.set('level', level);
		}
		const qs = params.toString();
		goto(resolve(`/jlpt${qs ? `?${qs}` : ''}` as Pathname), {
			keepFocus: true,
			noScroll: true
		});
	}
</script>

<div class="mx-auto flex max-w-6xl flex-col gap-6 px-4 py-6 sm:px-6 sm:py-8 lg:px-8">
	<section class="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
		<div class="space-y-1.5">
			<div
				class="inline-flex items-center gap-1.5 text-xs font-semibold tracking-wide text-primary-ink uppercase"
			>
				<Award class="size-4" aria-hidden="true" />
				Persiapan JLPT
			</div>
			<h1 class="text-2xl font-bold tracking-tight text-foreground sm:text-3xl lg:text-4xl">
				Simulasi Mock JLPT
			</h1>
			<p class="max-w-2xl text-sm text-muted-foreground sm:text-base">
				Uji kesiapan JLPT dengan format sesi berwaktu resmi, mode ketat, audio Choukai 1x putar, dan
				estimasi skor skala 0–180.
			</p>
		</div>
		<div class="flex flex-wrap items-center gap-2">
			<Button variant="outline" size="sm" href={resolve('/jlpt/placement')} class="gap-1.5">
				<Compass class="size-4" />
				Placement Test
			</Button>
			<Button variant="outline" size="sm" href={resolve('/jlpt/mistakes')} class="gap-1.5">
				<BookMarked class="size-4" />
				Bank Soal Salah
			</Button>
			<Button variant="outline" size="sm" href={resolve('/jlpt/analysis')} class="gap-1.5">
				<BarChart3 class="size-4" />
				Analisis Kelemahan
			</Button>
		</div>
	</section>

	{#if inProgressPackage && inProgressPackage.in_progress_attempt_id}
		<div
			class="flex flex-wrap items-center justify-between gap-4 rounded-2xl border-2 border-amber-300 bg-amber-50/70 p-4 dark:border-amber-800 dark:bg-amber-950/30"
			data-jlpt-resume-banner
		>
			<div class="flex items-start gap-3">
				<span
					class="mt-0.5 inline-flex size-9 shrink-0 items-center justify-center rounded-xl bg-amber-200/80 text-amber-900 dark:bg-amber-900/60 dark:text-amber-200"
				>
					<Timer class="size-5" aria-hidden="true" />
				</span>
				<div class="space-y-0.5">
					<p class="text-sm font-bold text-foreground">
						Anda memiliki simulasi yang belum selesai: {inProgressPackage.title}
					</p>
					<p class="text-xs text-muted-foreground">
						Batas waktu lanjut (24 jam):
						<strong>
							{formatResumeWindowRemaining(inProgressPackage.in_progress_resume_until)}
						</strong>
					</p>
				</div>
			</div>
			<Button
				href={resolve(`/jlpt/attempts/${inProgressPackage.in_progress_attempt_id}` as Pathname)}
				class="gap-1.5"
			>
				<Play class="size-4" />
				Lanjutkan Simulasi
			</Button>
		</div>
	{/if}

	<!-- Level filter pills -->
	<div class="flex flex-wrap items-center gap-2" role="tablist" aria-label="Filter level JLPT">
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
	{:else if items.length === 0}
		<Card.Root class="border-dashed">
			<Card.Content class="p-10 text-center text-sm text-muted-foreground">
				Belum ada paket simulasi JLPT yang tersedia untuk level ini.
			</Card.Content>
		</Card.Root>
	{:else}
		<div class="grid grid-cols-1 gap-5 md:grid-cols-2 lg:grid-cols-3">
			{#each items as pkg (pkg.id)}
				<Card.Root
					class="flex h-full flex-col justify-between overflow-hidden {pkg.has_access
						? 'border-border'
						: 'border-dashed bg-muted/20'}"
				>
					<Card.Content class="space-y-4 pt-6">
						<div class="flex flex-wrap items-center justify-between gap-2">
							<div class="flex flex-wrap items-center gap-1.5">
								<Badge variant="outline" class="font-bold">JLPT {pkg.level}</Badge>
								{#if pkg.is_free}
									<Badge
										variant="outline"
										class="gap-1 border-emerald-300 bg-emerald-50 text-emerald-800 dark:border-emerald-800 dark:bg-emerald-950/40 dark:text-emerald-300"
									>
										<Sparkles class="size-3" />
										Gratis
									</Badge>
								{:else if !pkg.has_access}
									<Badge variant="secondary" class="gap-1">
										<Lock class="size-3" />
										Terkunci
									</Badge>
								{:else}
									<Badge variant="secondary">Terbuka</Badge>
								{/if}
							</div>

							{#if pkg.in_progress_attempt_id}
								<Badge
									variant="outline"
									class="border-amber-300 bg-amber-50 text-amber-800 dark:border-amber-800 dark:bg-amber-950/40 dark:text-amber-300"
								>
									Sedang Berjalan
								</Badge>
							{/if}
						</div>

						<div class="space-y-1">
							<h2 class="text-lg font-bold tracking-tight text-foreground">{pkg.title}</h2>
							{#if pkg.description}
								<p class="line-clamp-2 text-xs leading-relaxed text-muted-foreground">
									{pkg.description}
								</p>
							{/if}
						</div>

						<div class="space-y-1.5 rounded-xl bg-muted/40 p-3 text-xs">
							<div class="flex items-center justify-between text-muted-foreground">
								<span>Total Soal</span>
								<span class="font-semibold text-foreground">{pkg.total_questions} soal</span>
							</div>
							<div class="flex items-center justify-between text-muted-foreground">
								<span class="inline-flex items-center gap-1">
									<Clock class="size-3.5" />
									Total Durasi
								</span>
								<span class="font-semibold text-foreground">
									{pkg.total_duration_minutes} menit
								</span>
							</div>
							<div class="flex items-center justify-between text-muted-foreground">
								<span>Sesi Berwaktu</span>
								<span class="font-semibold text-foreground">{pkg.sessions.length} sesi</span>
							</div>
						</div>

						{#if pkg.attempts_count > 0}
							<div class="flex items-center justify-between text-xs">
								<span class="text-muted-foreground">Riwayat: {pkg.attempts_count}× percobaan</span>
								{#if pkg.best_estimated_score !== null}
									<span class="inline-flex items-center gap-1 font-semibold text-foreground">
										{#if pkg.best_estimated_passed}
											<CheckCircle2 class="size-3.5 text-emerald-600" />
										{/if}
										Terbaik: {pkg.best_estimated_score}/180 (Est.)
									</span>
								{/if}
							</div>
						{/if}
					</Card.Content>

					<Card.Footer
						class="flex items-center justify-end gap-2 border-t border-border/50 bg-muted/15 py-4"
					>
						{#if pkg.in_progress_attempt_id}
							<Button
								href={resolve(`/jlpt/attempts/${pkg.in_progress_attempt_id}` as Pathname)}
								class="w-full gap-1.5"
							>
								<Play class="size-4" />
								Lanjutkan Sesi
							</Button>
						{:else if pkg.has_access}
							<Button href={resolve(`/jlpt/mock/${pkg.id}` as Pathname)} class="w-full gap-1.5">
								Lihat Detail & Mulai
								<ArrowRight class="size-4" />
							</Button>
						{:else}
							<Button
								variant="outline"
								href={resolve(`/pricing/${pkg.level}` as Pathname)}
								class="w-full gap-1.5"
							>
								<Lock class="size-4" />
								Buka Akses {pkg.level}
							</Button>
						{/if}
					</Card.Footer>
				</Card.Root>
			{/each}
		</div>

		{#if meta.total > items.length}
			<p class="text-center text-xs text-muted-foreground">
				Menampilkan {items.length} dari {meta.total} paket simulasi.
			</p>
		{/if}
	{/if}
</div>
