<script lang="ts">
	import { goto } from '$app/navigation';
	import { resolve } from '$app/paths';
	import type { Pathname } from '$app/types';
	import { SvelteURLSearchParams } from 'svelte/reactivity';
	import { Badge } from '$lib/components/ui/badge/index.js';
	import { Button } from '$lib/components/ui/button/index.js';
	import * as Card from '$lib/components/ui/card/index.js';
	import type { PaginationMeta } from '$lib/models/pagination.model';
	import type { JlptStudentPackageSummary } from '../../domain/entities/jlpt.entity';
	import LearningPageHeader from '$lib/components/learning-page-header.svelte';
	import JlptNavigation from '../components/jlpt-navigation.svelte';
	import JlptLevelFilter from '../components/jlpt-level-filter.svelte';
	import { formatResumeWindowRemaining } from '../models/jlpt-exam.model';
	import {
		ArrowRight,
		CircleCheck as CheckCircle2,
		Clock,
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

<div class="mx-auto flex flex-col gap-6 p-4 pb-6 sm:p-6 sm:pb-8">
	<LearningPageHeader title="Simulasi Mock JLPT">
		Uji kesiapanmu dengan batas waktu resmi, mode ketat, dan audio Choukai sekali putar. Lihat estimasi skor pada skala 0–180.
	</LearningPageHeader>
	<JlptNavigation current="/jlpt" />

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

	<JlptLevelFilter {selectedLevel} {selectLevel} />

	{#if loadError}
		<div
			class="rounded-xl border border-destructive/40 bg-destructive/10 p-4 text-sm text-destructive"
		>
			{loadError}
		</div>
	{:else if items.length === 0}
		<Card.Root>
			<Card.Content class="text-center text-muted-foreground">
				Belum ada paket simulasi JLPT yang tersedia untuk level ini.
			</Card.Content>
		</Card.Root>
	{:else}
		<div class="grid grid-cols-1 gap-5 md:grid-cols-2 lg:grid-cols-3">
			{#each items as pkg (pkg.id)}
				<Card.Root>
					<Card.Content class="flex flex-1 flex-col gap-3">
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
							<Card.Title role="heading" aria-level={2}>{pkg.title}</Card.Title>
							{#if pkg.description}
								<Card.Description>{pkg.description}</Card.Description>
							{/if}
						</div>

						<div class="space-y-1.5 text-xs">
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

					<Card.Footer>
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
