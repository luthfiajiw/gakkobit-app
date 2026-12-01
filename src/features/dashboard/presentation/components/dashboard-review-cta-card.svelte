<script lang="ts">
	import { Badge } from '$lib/components/ui/badge/index.js';
	import { Button } from '$lib/components/ui/button/index.js';
	import * as Card from '$lib/components/ui/card/index.js';
	import type { SrsSummary } from '$features/srs/domain/entities/srs.entity';
	import { ArrowRight, BookOpen, CheckCircle2, Layers, Sparkles } from 'lucide-svelte';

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

<Card.Root class="relative overflow-hidden border-primary/20 bg-card shadow-xs">
	<div
		aria-hidden="true"
		class="pointer-events-none absolute -top-12 -right-12 size-44 rounded-full bg-primary/10 blur-2xl"
	></div>
	<Card.Content class="relative flex h-full flex-col justify-between gap-6 p-6">
		{#if !hasEnrolledTopics}
			<div class="flex flex-col gap-3">
				<Badge variant="secondary" class="w-fit gap-1.5 px-3 py-1 text-xs font-semibold">
					<Sparkles class="size-3.5 text-primary" />
					Spaced Repetition (SRS)
				</Badge>
				<div class="space-y-1.5">
					<h2 class="text-xl font-bold tracking-tight text-foreground sm:text-2xl">
						Mulai hafalan kosakata harian Anda
					</h2>
					<p class="max-w-xl text-sm leading-relaxed text-muted-foreground">
						Anda belum mendaftarkan topik kotoba ke sistem pengulangan berjarak. Pilih topik
						pertama Anda dan Gakkobit akan menjadwalkan waktu review terbaik secara otomatis.
					</p>
				</div>
			</div>

			<div class="flex flex-wrap items-center gap-3">
				<Button href="/kotoba" class="gap-2">
					<BookOpen class="size-4" />
					Pilih Topik Kotoba
					<ArrowRight class="size-4" />
				</Button>
			</div>
		{:else}
			<div class="flex flex-col gap-4">
				<div class="flex flex-wrap items-center justify-between gap-2">
					<Badge
						variant={isAllDoneToday ? 'secondary' : 'default'}
						class="gap-1.5 px-3 py-1 text-xs font-semibold"
					>
						{#if isAllDoneToday}
							<CheckCircle2 class="size-3.5 text-emerald-600 dark:text-emerald-400" />
							Review Hari Ini Selesai
						{:else}
							<Layers class="size-3.5" />
							Sesi Review Siap
						{/if}
					</Badge>
					<span class="text-xs font-medium text-muted-foreground">
						{summary?.enrolled_topics_count ?? 0} topik terdaftar · {summary?.total_cards ?? 0} kartu
					</span>
				</div>

				<div class="space-y-1">
					{#if isAllDoneToday}
						<h2 class="text-xl font-bold tracking-tight text-foreground sm:text-2xl">
							Kerja bagus! Semua kartu hari ini sudah direview
						</h2>
						<p class="text-sm text-muted-foreground">
							Kembali lagi besok saat jadwal review berikutnya tiba, atau tambah topik kotoba baru
							untuk memperkaya kosakata Anda.
						</p>
					{:else}
						<h2 class="text-xl font-bold tracking-tight text-foreground sm:text-2xl">
							Review hari ini: <span class="text-primary">{dueCount} kata</span>
						</h2>
						<p class="text-sm text-muted-foreground">
							Kata baru siap dipelajari: <strong class="font-semibold text-foreground"
								>{readyNewToday}</strong
							>
							{#if summary}
								<span class="ml-1 text-xs">
									({summary.new_introduced_today}/{summary.daily_new_limit} kuota baru hari ini)
								</span>
							{/if}
						</p>
					{/if}
				</div>

				<div class="grid grid-cols-2 gap-3 sm:max-w-md">
					<div class="rounded-xl border bg-muted/40 px-3.5 py-2.5">
						<p class="text-xs text-muted-foreground">Jatuh Tempo</p>
						<p class="mt-0.5 text-2xl font-bold text-foreground">{dueCount}</p>
					</div>
					<div class="rounded-xl border bg-muted/40 px-3.5 py-2.5">
						<p class="text-xs text-muted-foreground">Kata Baru Siap</p>
						<p class="mt-0.5 text-2xl font-bold text-foreground">{readyNewToday}</p>
					</div>
				</div>
			</div>

			<div class="flex flex-wrap items-center gap-3">
				<Button href="/review" class="gap-2" variant={isAllDoneToday ? 'outline' : 'default'}>
					<Layers class="size-4" />
					{isAllDoneToday ? 'Buka Halaman Review' : 'Mulai Review'}
					<ArrowRight class="size-4" />
				</Button>
				<Button href="/kotoba" variant="ghost" class="gap-1.5 text-muted-foreground">
					<BookOpen class="size-4" />
					Jelajahi Kotoba
				</Button>
			</div>
		{/if}
	</Card.Content>
</Card.Root>
