<script lang="ts">
	import { resolve } from '$app/paths';
	import { Badge } from '$lib/components/ui/badge/index.js';
	import * as Card from '$lib/components/ui/card/index.js';
	import type { LearningProgress } from '$features/activity/domain/entities/activity.entity';
	import {
		BookOpenText,
		BookText,
		Headphones,
		Languages,
		LayoutGrid,
		Mic,
		PenTool
	} from 'lucide-svelte';

	interface Props {
		progress: LearningProgress | null;
	}

	let { progress }: Props = $props();

	function clampPct(part: number, total: number): number {
		if (total <= 0) return 0;
		return Math.round(Math.min(100, Math.max(0, (part / total) * 100)));
	}
</script>

<Card.Root data-dashboard-module-progress>
	<Card.Header>
		<div class="flex flex-wrap items-start justify-between gap-3">
			<div class="flex items-start gap-3">
				<span
					class="inline-flex size-10 shrink-0 items-center justify-center rounded-xl bg-secondary text-primary"
				>
					<LayoutGrid class="size-5" aria-hidden="true" />
				</span>
				<div class="flex flex-col gap-0.5">
					<Card.Title class="text-base font-bold sm:text-lg">Progres Modul</Card.Title>
					<Card.Description class="text-xs">
						Ringkasan pencapaian belajar lintas 6 modul bahasa Jepang Anda.
					</Card.Description>
				</div>
			</div>
			<a
				href={resolve('/(protected)/belajar')}
				class="text-xs font-semibold text-primary hover:underline"
			>
				Buka Hub Belajar →
			</a>
		</div>
	</Card.Header>

	<Card.Content>
		{#if !progress}
			<p class="py-4 text-center text-sm text-muted-foreground">
				Data progres modul belum tersedia saat ini.
			</p>
		{:else}
			<div class="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
				<a
					href={resolve('/(protected)/kotoba')}
					class="group flex flex-col justify-between gap-2 rounded-xl border border-border bg-card p-3.5 transition-colors hover:border-primary/40 hover:bg-muted/30"
				>
					<div class="flex items-center justify-between gap-2">
						<span class="inline-flex items-center gap-1.5 text-sm font-semibold text-foreground">
							<Languages class="size-4 text-kelp-600 dark:text-kelp-400" aria-hidden="true" />
							Kotoba
						</span>
						<Badge variant="outline" class="text-[11px] tabular-nums">
							{progress.kotoba.mastered_cards} dikuasai
						</Badge>
					</div>
					<div class="space-y-1">
						<p class="text-xs text-muted-foreground tabular-nums">
							{progress.kotoba.enrolled_cards} kartu terdaftar di SRS
						</p>
						<div class="h-1.5 w-full overflow-hidden rounded-full bg-muted">
							<div
								class="h-full bg-kelp-600"
								style:width={`${clampPct(progress.kotoba.mastered_cards, progress.kotoba.enrolled_cards)}%`}
							></div>
						</div>
					</div>
				</a>

				<a
					href={resolve('/(protected)/kanji')}
					class="group flex flex-col justify-between gap-2 rounded-xl border border-border bg-card p-3.5 transition-colors hover:border-primary/40 hover:bg-muted/30"
				>
					<div class="flex items-center justify-between gap-2">
						<span class="inline-flex items-center gap-1.5 text-sm font-semibold text-foreground">
							<PenTool class="size-4 text-amber-600 dark:text-amber-400" aria-hidden="true" />
							Kanji
						</span>
						<Badge variant="outline" class="text-[11px] tabular-nums">
							{progress.kanji.mastered_cards} dikuasai
						</Badge>
					</div>
					<div class="space-y-1">
						<p class="text-xs text-muted-foreground tabular-nums">
							{progress.kanji.enrolled_cards} / {progress.kanji.total_published} kanji di SRS
						</p>
						<div class="h-1.5 w-full overflow-hidden rounded-full bg-muted">
							<div
								class="h-full bg-amber-500"
								style:width={`${clampPct(progress.kanji.enrolled_cards, progress.kanji.total_published)}%`}
							></div>
						</div>
					</div>
				</a>

				<a
					href={resolve('/(protected)/bunpou')}
					class="group flex flex-col justify-between gap-2 rounded-xl border border-border bg-card p-3.5 transition-colors hover:border-primary/40 hover:bg-muted/30"
				>
					<div class="flex items-center justify-between gap-2">
						<span class="inline-flex items-center gap-1.5 text-sm font-semibold text-foreground">
							<BookText class="size-4 text-sky-600 dark:text-sky-400" aria-hidden="true" />
							Bunpou
						</span>
						<Badge variant="outline" class="text-[11px] tabular-nums">
							{progress.grammar.mastered_cards} dikuasai
						</Badge>
					</div>
					<div class="space-y-1">
						<p class="text-xs text-muted-foreground tabular-nums">
							{progress.grammar.enrolled_cards} / {progress.grammar.total_published} pola di SRS
						</p>
						<div class="h-1.5 w-full overflow-hidden rounded-full bg-muted">
							<div
								class="h-full bg-sky-500"
								style:width={`${clampPct(progress.grammar.enrolled_cards, progress.grammar.total_published)}%`}
							></div>
						</div>
					</div>
				</a>

				<a
					href={resolve('/(protected)/dokkai')}
					class="group flex flex-col justify-between gap-2 rounded-xl border border-border bg-card p-3.5 transition-colors hover:border-primary/40 hover:bg-muted/30"
				>
					<div class="flex items-center justify-between gap-2">
						<span class="inline-flex items-center gap-1.5 text-sm font-semibold text-foreground">
							<BookOpenText class="size-4 text-emerald-600 dark:text-emerald-400" aria-hidden="true" />
							Dokkai
						</span>
						<Badge variant="outline" class="text-[11px] tabular-nums">
							{clampPct(progress.reading.completed_count, progress.reading.total_published)}%
						</Badge>
					</div>
					<div class="space-y-1">
						<p class="text-xs text-muted-foreground tabular-nums">
							{progress.reading.completed_count} / {progress.reading.total_published} bacaan selesai
						</p>
						<div class="h-1.5 w-full overflow-hidden rounded-full bg-muted">
							<div
								class="h-full bg-emerald-600"
								style:width={`${clampPct(progress.reading.completed_count, progress.reading.total_published)}%`}
							></div>
						</div>
					</div>
				</a>

				<a
					href={resolve('/(protected)/choukai')}
					class="group flex flex-col justify-between gap-2 rounded-xl border border-border bg-card p-3.5 transition-colors hover:border-primary/40 hover:bg-muted/30"
				>
					<div class="flex items-center justify-between gap-2">
						<span class="inline-flex items-center gap-1.5 text-sm font-semibold text-foreground">
							<Headphones class="size-4 text-violet-600 dark:text-violet-400" aria-hidden="true" />
							Choukai
						</span>
						<Badge variant="outline" class="text-[11px] tabular-nums">
							{clampPct(progress.listening.completed_sets, progress.listening.total_published_sets)}%
						</Badge>
					</div>
					<div class="space-y-1">
						<p class="text-xs text-muted-foreground tabular-nums">
							{progress.listening.completed_sets} / {progress.listening.total_published_sets} set
							selesai
						</p>
						<div class="h-1.5 w-full overflow-hidden rounded-full bg-muted">
							<div
								class="h-full bg-violet-600"
								style:width={`${clampPct(progress.listening.completed_sets, progress.listening.total_published_sets)}%`}
							></div>
						</div>
					</div>
				</a>

				<a
					href={resolve('/(protected)/shadowing')}
					class="group flex flex-col justify-between gap-2 rounded-xl border border-border bg-card p-3.5 transition-colors hover:border-primary/40 hover:bg-muted/30"
				>
					<div class="flex items-center justify-between gap-2">
						<span class="inline-flex items-center gap-1.5 text-sm font-semibold text-foreground">
							<Mic class="size-4 text-rose-600 dark:text-rose-400" aria-hidden="true" />
							Shadowing
						</span>
						<Badge variant="outline" class="text-[11px] tabular-nums">
							Rata-rata {Math.round(progress.speaking.average_best_score)}%
						</Badge>
					</div>
					<div class="space-y-1">
						<p class="text-xs text-muted-foreground tabular-nums">
							{progress.speaking.practiced_items} kalimat · kuota {progress.speaking.daily_quota_used}/{progress.speaking.daily_quota_limit}
						</p>
						<div class="h-1.5 w-full overflow-hidden rounded-full bg-muted">
							<div
								class="h-full bg-rose-600"
								style:width={`${Math.min(100, Math.max(0, Math.round(progress.speaking.average_best_score)))}%`}
							></div>
						</div>
					</div>
				</a>
			</div>
		{/if}
	</Card.Content>
</Card.Root>
