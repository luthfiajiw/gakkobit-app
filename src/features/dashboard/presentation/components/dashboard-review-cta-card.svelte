<script lang="ts">
	import kotobaStudyBanner from '$lib/assets/images/dashboard-flashcard-bg.jpg';
	import { Badge } from '$lib/components/ui/badge/index.js';
	import { Button } from '$lib/components/ui/button/index.js';
	import * as Card from '$lib/components/ui/card/index.js';
	import type { SrsSummary } from '$features/srs/domain/entities/srs.entity';
	import { ArrowRight, BookOpen, CheckCircle2, Clock, Layers } from 'lucide-svelte';

	interface Props {
		summary: SrsSummary | null;
	}

	let { summary }: Props = $props();

	const hasEnrolledTopics = $derived((summary?.enrolled_topics_count ?? 0) > 0);
	const dueCount = $derived(summary?.due_count ?? 0);
	const newAvailableCount = $derived(summary?.new_available_count ?? 0);
	const remainingNewQuota = $derived(
		summary ? Math.max(0, summary.daily_new_limit - summary.new_introduced_today) : 0
	);
	const readyNewToday = $derived(Math.min(newAvailableCount, remainingNewQuota));
	const totalReadyNow = $derived(dueCount + readyNewToday);
	const isAllDoneToday = $derived(hasEnrolledTopics && totalReadyNow === 0);
</script>

<Card.Root class="seigaiha-accent relative py-6 lg:py-8">
	<Card.Content class="relative lg:px-8">
		<div class="grid grid-cols-1 items-center gap-6 md:grid-cols-12">
			<div class="flex h-full flex-col justify-between gap-5 md:col-span-7">
				{#if !hasEnrolledTopics}
					<Badge variant="secondary" class="h-auto gap-1.5 px-3.5 py-1 text-xs font-semibold">
						Spaced Repetition (SRS)
					</Badge>

					<header class="flex flex-col gap-2">
						<h2
							class="text-2xl font-bold tracking-tight text-balance text-foreground sm:text-[28px] sm:leading-tight"
						>
							Mulai hafalan kosakata harian Anda
						</h2>
						<p class="max-w-prose text-sm leading-relaxed text-pretty text-muted-foreground">
							Anda belum mendaftarkan topik kotoba ke sistem pengulangan berjarak. Pilih topik
							pertama Anda dan Gakkobit akan menjadwalkan waktu review terbaik secara otomatis.
						</p>
					</header>

					<footer class="flex flex-wrap items-center gap-3 pt-1">
						<Button href="/kotoba">
							<BookOpen data-icon="inline-start" aria-hidden="true" />
							Pilih Topik Kotoba
							<ArrowRight data-icon="inline-end" aria-hidden="true" />
						</Button>
					</footer>
				{:else}
					<div class="flex flex-wrap items-center gap-2">
						{#if isAllDoneToday}
							<Badge
								variant="outline"
								class="h-auto gap-1.5 border-emerald-300 bg-emerald-100/80 px-3.5 py-1 text-xs font-semibold text-emerald-900 dark:border-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-200"
								role="status"
							>
								<CheckCircle2
									class="size-3.5 text-emerald-700 dark:text-emerald-400"
									aria-hidden="true"
								/>
								Review Hari Ini Selesai
							</Badge>
						{:else}
							<Badge
								variant="default"
								class="h-auto gap-1.5 px-3.5 py-1 text-xs font-semibold"
								role="status"
							>
								<Layers class="size-3.5" aria-hidden="true" />
								Sesi Review Siap
							</Badge>
						{/if}
					</div>

					<header class="flex flex-col gap-2">
						{#if isAllDoneToday}
							<h2
								class="text-2xl font-bold tracking-tight text-balance text-foreground sm:text-[28px] sm:leading-tight"
							>
								Kerja bagus! Semua kartu hari ini sudah direview
							</h2>
							<p class="max-w-prose text-sm leading-relaxed text-pretty text-muted-foreground">
								Kembali lagi besok saat jadwal review berikutnya tiba, atau tambah topik kotoba baru
								untuk memperkaya kosakata Anda.
							</p>
						{:else}
							<h2
								class="text-2xl font-bold tracking-tight text-balance text-foreground sm:text-[28px] sm:leading-tight"
							>
								Review hari ini: <span class="text-primary">{dueCount} kata</span>
							</h2>
							<p class="max-w-prose text-sm leading-relaxed text-pretty text-muted-foreground">
								Kata baru siap dipelajari: <strong class="font-semibold text-foreground">
									{readyNewToday}
								</strong>
								{#if summary}
									<span class="ml-1 text-xs tabular-nums">
										({summary.new_introduced_today}/{summary.daily_new_limit} kuota baru hari ini)
									</span>
								{/if}
							</p>
						{/if}
					</header>

					<div class="grid grid-cols-2 gap-3">
						<div
							class="flex flex-col gap-1 rounded-2xl border border-border/60 bg-secondary/70 p-4"
						>
							<div class="flex items-center gap-1.5 text-primary">
								<Clock class="size-4 shrink-0" aria-hidden="true" />
								<span class="text-xs font-semibold">Jatuh Tempo</span>
							</div>
							<span class="font-mono text-2xl font-bold text-foreground tabular-nums sm:text-3xl">
								{dueCount}
							</span>
						</div>

						<div
							class="flex flex-col gap-1 rounded-2xl border border-amber-200/70 bg-amber-50/80 p-4 dark:border-amber-900/50 dark:bg-amber-950/30"
						>
							<div class="flex items-center gap-1.5 text-amber-800 dark:text-amber-300">
								<BookOpen class="size-4 shrink-0" aria-hidden="true" />
								<span class="text-xs font-semibold">Kata Baru Siap</span>
							</div>
							<span class="font-mono text-2xl font-bold text-foreground tabular-nums sm:text-3xl">
								{readyNewToday}
							</span>
						</div>
					</div>

					<footer class="flex flex-wrap items-center gap-3 pt-1">
						{#if isAllDoneToday}
							<Button href="/kotoba">
								<BookOpen data-icon="inline-start" aria-hidden="true" />
								Jelajahi Kotoba
							</Button>
							<Button href="/review" variant="secondary">
								<Layers data-icon="inline-start" aria-hidden="true" />
								Halaman Review
								<ArrowRight data-icon="inline-end" aria-hidden="true" />
							</Button>
						{:else}
							<Button href="/review">
								<Layers data-icon="inline-start" aria-hidden="true" />
								Mulai Review
								<ArrowRight data-icon="inline-end" aria-hidden="true" />
							</Button>
							<Button href="/kotoba" variant="secondary">
								<BookOpen data-icon="inline-start" aria-hidden="true" />
								Jelajahi Kotoba
							</Button>
						{/if}
					</footer>
				{/if}
			</div>

			<div class="flex justify-center md:col-span-5">
				<div
					class="max-h-[250px] w-full overflow-hidden rounded-2xl border border-border/60 bg-secondary/60 p-2"
				>
					<img
						src={kotobaStudyBanner}
						alt="Ilustrasi meja belajar bahasa Jepang dengan buku catatan dan kartu kotoba"
						class="rounded-xl object-cover object-center"
					/>
				</div>
			</div>
		</div>
	</Card.Content>
</Card.Root>

<style>
	:global(.seigaiha-accent) {
		background-image:
			radial-gradient(
				circle at 100% 150%,
				color-mix(in oklch, var(--color-primary), transparent 93%) 24%,
				transparent 25%
			),
			radial-gradient(
				circle at 0% 150%,
				color-mix(in oklch, var(--color-primary), transparent 93%) 24%,
				transparent 25%
			),
			radial-gradient(
				circle at 50% 100%,
				color-mix(in oklch, var(--color-primary), transparent 95%) 34%,
				transparent 35%
			);
		background-size: 32px 16px;
	}
</style>
