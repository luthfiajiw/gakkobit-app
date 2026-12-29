<script lang="ts">
	import { resolve } from '$app/paths';
	import type { Pathname } from '$app/types';
	import { Badge } from '$lib/components/ui/badge/index.js';
	import { Button } from '$lib/components/ui/button/index.js';
	import * as Card from '$lib/components/ui/card/index.js';
	import type { PlacementResultSummary } from '../../domain/entities/jlpt-placement.entity';
	import { formatAttemptDate } from '../models/jlpt-exam.model';
	import { formatAccuracyPct, getAccuracyTone } from '../models/jlpt-mistake.model';
	import { normalizePlacementCtaRoute } from '../models/jlpt-placement.model';
	import { ArrowRight, Award, BookBookmark as BookMarked, BookOpen, Compass, Info, Target } from '@lucide/svelte';

	interface Props {
		result: PlacementResultSummary;
	}

	let { result }: Props = $props();

	const recommendedCourseHref = $derived(
		result.recommended_course
			? (`/courses/${encodeURIComponent(result.recommended_course.course_id)}` as Pathname)
			: ('/courses' as Pathname)
	);
</script>

<div class="space-y-6" data-placement-result>
	<Card.Root class="overflow-hidden border-2 border-primary/40">
		<Card.Header class="border-b border-border/60 bg-primary/5 pb-5">
			<div class="flex flex-wrap items-start justify-between gap-4">
				<div class="space-y-1.5">
					<div class="flex flex-wrap items-center gap-2">
						<Badge variant="default" class="gap-1">
							<Compass class="size-3" />
							Hasil Placement Test
						</Badge>
						<Badge variant="outline" class="gap-1 text-xs">
							<Info class="size-3" />
							Rekomendasi Belajar
						</Badge>
					</div>
					<h2 class="text-2xl font-bold tracking-tight text-foreground sm:text-3xl">
						Level Saat Ini: <span class="text-primary-ink">{result.current_level}</span>
					</h2>
					<p class="text-xs text-muted-foreground">
						Selesai pada {formatAttemptDate(result.completed_at)}
					</p>
				</div>

				<div
					class="rounded-xl border border-primary/30 bg-background px-4 py-3 text-left sm:text-right"
				>
					<p class="text-[11px] font-medium text-muted-foreground uppercase">Rekomendasi Mulai</p>
					<p class="text-xl font-extrabold text-primary-ink">{result.recommended_level}</p>
				</div>
			</div>
		</Card.Header>

		<Card.Content class="space-y-6 pt-6">
			<p class="text-sm leading-relaxed text-foreground">{result.summary_text}</p>

			<div
				class="flex items-start gap-2.5 rounded-xl border border-sky-200 bg-sky-50/60 p-3.5 text-xs text-sky-950 dark:border-sky-900 dark:bg-sky-950/20 dark:text-sky-200"
			>
				<Info class="mt-0.5 size-4 shrink-0 text-sky-600" />
				<span>
					Hasil Placement Test bersifat <strong>rekomendasi saja</strong>
					 dan tidak membuka atau mengubah progres pelajaran Anda secara otomatis.
				</span>
			</div>

			<!-- Recommended Course CTA -->
			<div
				class="flex flex-wrap items-center justify-between gap-4 rounded-xl border border-border bg-muted/25 p-4"
			>
				<div class="space-y-0.5">
					<p class="text-xs font-medium text-muted-foreground">Rekomendasi Kursus</p>
					<p class="text-base font-bold text-foreground">
						{result.recommended_course
							? result.recommended_course.title
							: `Mulai Belajar Level ${result.recommended_level}`}
					</p>
				</div>
				<Button href={resolve(recommendedCourseHref)} class="gap-1.5">
					<BookOpen class="size-4" />
					Buka Kursus {result.recommended_level}
					<ArrowRight class="size-4" />
				</Button>
			</div>

			<!-- Per-skill breakdown -->
			{#if result.skill_breakdown.length > 0}
				<div class="space-y-3">
					<h3 class="flex items-center gap-1.5 text-sm font-semibold text-foreground">
						<Award class="size-4 text-primary-ink" />
						Akurasi per Kemampuan
					</h3>
					<div class="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
						{#each result.skill_breakdown as skill (skill.skill)}
							{@const tone = getAccuracyTone(skill.accuracy_pct)}
							<div class="space-y-2 rounded-xl border border-border bg-card p-3.5">
								<div class="flex items-center justify-between gap-2">
									<span class="text-xs font-semibold text-foreground">{skill.label}</span>
									<span class="text-xs font-bold text-foreground tabular-nums">
										{formatAccuracyPct(skill.accuracy_pct)}
									</span>
								</div>
								<div class="h-2 w-full overflow-hidden rounded-full bg-muted">
									<div
										class="h-full {tone === 'weak'
											? 'bg-rose-500'
											: tone === 'moderate'
												? 'bg-amber-500'
												: 'bg-emerald-500'}"
										style:width={`${Math.min(100, Math.round(skill.accuracy_pct))}%`}
									></div>
								</div>
								<p class="text-[11px] text-muted-foreground">
									Benar {skill.correct_answers}/{skill.total_answers} soal
								</p>
							</div>
						{/each}
					</div>
				</div>
			{/if}

			<!-- Weak Module CTAs -->
			{#if result.weak_module_ctas.length > 0}
				<div class="space-y-3">
					<h3 class="flex items-center gap-1.5 text-sm font-semibold text-foreground">
						<Target class="size-4 text-amber-600" />
						Modul yang Disarankan untuk Diperkuat
					</h3>
					<div class="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
						{#each result.weak_module_ctas as cta (cta.skill)}
							{@const targetRoute = normalizePlacementCtaRoute(cta.route, cta.skill)}
							<Button
								variant="outline"
								href={resolve(targetRoute as Pathname)}
								class="h-auto justify-between gap-2 px-4 py-3 text-left"
							>
								<div>
									<p class="text-sm font-semibold text-foreground">{cta.label}</p>
									<p class="text-xs text-muted-foreground">
										Akurasi: {formatAccuracyPct(cta.accuracy_pct)}
									</p>
								</div>
								<ArrowRight class="size-4 shrink-0 text-primary-ink" />
							</Button>
						{/each}
					</div>
				</div>
			{/if}

			<div class="grid gap-3 border-t border-border/60 pt-4 sm:flex sm:flex-wrap sm:justify-end">
				<Button variant="outline" href={resolve('/jlpt/mistakes')} class="gap-1.5">
					<BookMarked class="size-4" />
					Review Soal Salah
				</Button>
				<Button variant="outline" href={resolve('/jlpt')}>Katalog Simulasi JLPT</Button>
			</div>
		</Card.Content>
	</Card.Root>
</div>
