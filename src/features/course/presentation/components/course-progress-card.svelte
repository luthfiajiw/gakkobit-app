<script lang="ts">
	import { Badge } from '$lib/components/ui/badge';
	import { Button } from '$lib/components/ui/button';
	import * as Card from '$lib/components/ui/card';
	import { Progress } from '$lib/components/ui/progress';
	import type { DashboardCourseResume } from '$features/dashboard/presentation/server/dashboard-course-resume';
	import { ArrowRightIcon, TrendingUpIcon } from '@lucide/svelte';

	let { resume }: { resume: DashboardCourseResume } = $props();
	const lesson = $derived('lessonId' in resume ? resume : null);
	const percent = $derived(
		lesson ? Math.round((lesson.completedLessons / lesson.totalLessons) * 100) : null
	);
</script>

<Card.Root class="min-w-0">
	<Card.Content class="flex flex-col gap-5">
		<div class="flex items-center justify-between gap-2">
			<div class="flex items-center gap-2.5">
				<span
					class="inline-flex size-8 shrink-0 items-center justify-center rounded-lg bg-amber-100/80 text-amber-800 dark:bg-amber-950/50 dark:text-amber-300"
				>
					<TrendingUpIcon class="size-4" aria-hidden="true" />
				</span>
				<Card.Title class="text-base font-bold sm:text-lg">Progres Belajarmu</Card.Title>
			</div>
			{#if percent !== null}
				<Badge variant="secondary" class="tabular-nums">{percent}%</Badge>
			{/if}
		</div>
		{#if 'course' in resume}
			<div class="space-y-3 rounded-xl bg-secondary/60 p-4">
				<h3 class="font-bold text-foreground">{resume.course.title}</h3>
				{#if lesson && percent !== null}
					<Progress value={percent} class="h-2 bg-background" aria-label="Progres belajar" />
					<p class="text-sm text-muted-foreground">
						{lesson.completedLessons} dari {lesson.totalLessons} materi selesai
					</p>
				{:else if resume.kind === 'completed'}
					<p class="text-sm font-medium text-primary-ink">Kursus selesai!</p>
				{:else}
					<p class="text-sm text-muted-foreground">Lihat progres modul di detail kursus.</p>
				{/if}
			</div>
			<Button
				href={lesson
					? `/courses/${encodeURIComponent(lesson.course.id)}/lessons?lesson=${encodeURIComponent(lesson.lessonId)}`
					: `/courses/${encodeURIComponent(resume.course.id)}`}
			>
				{lesson ? 'Lanjut Belajar' : 'Lihat Detail Kursus'}
				<ArrowRightIcon data-icon="inline-end" aria-hidden="true" />
			</Button>
		{:else}
			<p class="text-sm text-pretty text-muted-foreground">
				{resume.kind === 'error'
					? 'Progres belum dapat dimuat. Kamu tetap bisa membuka kursus dari daftar.'
					: 'Pilih kursus dan mulai belajar untuk melihat progresmu di sini.'}
			</p>
		{/if}
	</Card.Content>
</Card.Root>
