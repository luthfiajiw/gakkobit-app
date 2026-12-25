<script lang="ts">
	import { resolve } from '$app/paths';
	import courseCover from '$lib/assets/images/dashboard-flashcard-bg.jpg';
	import { Badge } from '$lib/components/ui/badge';
	import { Button } from '$lib/components/ui/button';
	import * as Card from '$lib/components/ui/card';
	import { ArrowRight, BookOpen } from '@lucide/svelte';
	import type { DashboardCourseResume } from '../server/dashboard-course-resume';

	let { resume }: { resume: DashboardCourseResume } = $props();

	const course = $derived('course' in resume ? resume.course : null);
	const lesson = $derived('lessonId' in resume ? resume : null);
	const heading = $derived.by(() => {
		switch (resume.kind) {
			case 'lesson':
				return resume.lessonTitle;
			case 'module':
				return `Lanjutkan ${resume.moduleTitle}`;
			case 'course':
				return 'Lihat progres kursus Anda';
			case 'completed':
				return 'Kursus selesai!';
			case 'error':
				return 'Progres kursus belum dapat dimuat';
			default:
				return 'Mulai belajar bahasa Jepang';
		}
	});
	const href = $derived(
		lesson
			? `${resolve(`/courses/${encodeURIComponent(lesson.course.id)}/lessons`)}?${new URLSearchParams({ lesson: lesson.lessonId })}`
			: resume.kind === 'course'
				? resolve(`/courses/${encodeURIComponent(resume.course.id)}`)
				: resolve('/courses')
	);
	const buttonLabel = $derived.by(() => {
		switch (resume.kind) {
			case 'lesson':
				return 'Lanjutkan Materi';
			case 'module':
				return 'Lanjutkan Modul';
			case 'course':
				return 'Lihat Detail Kursus';
			default:
				return 'Jelajahi Kursus';
		}
	});
</script>

<Card.Root class="bg-seigaiha bg-size-[32px_16px] py-6 lg:py-8">
	<Card.Content class="lg:px-8">
		<div class="grid grid-cols-1 items-center gap-6 md:grid-cols-12">
			<div class="flex h-full flex-col items-start justify-between gap-5 md:col-span-7">
				<Badge variant="secondary" class="h-auto gap-1.5 px-3.5 py-1 text-xs font-semibold">
					<BookOpen class="size-3.5" aria-hidden="true" />
					Lanjutkan Kursus
				</Badge>

				<header class="flex flex-col gap-2">
					{#if course}
						<p class="text-sm font-semibold text-primary-ink">{course.title}</p>
					{/if}
					<h2
						class="text-2xl font-bold tracking-tight text-balance text-foreground sm:text-[28px] sm:leading-tight"
					>
						{heading}
					</h2>
					<p class="max-w-prose text-sm leading-relaxed text-pretty text-muted-foreground">
						{#if lesson}
							{#if lesson.kind === 'lesson'}
								{lesson.moduleTitle} ·
							{/if}
							{lesson.completedLessons} dari {lesson.totalLessons} materi kursus selesai
						{:else if resume.kind === 'course'}
							Buka detail kursus untuk melihat progres dan persyaratan modul.
						{:else if resume.kind === 'completed'}
							Pilih kursus lain untuk melanjutkan perjalanan belajar Anda.
						{:else if resume.kind === 'error'}
							Anda tetap bisa membuka materi dari daftar kursus.
						{:else}
							Pilih kursus yang sesuai dengan level Anda untuk mulai belajar.
						{/if}
					</p>
				</header>

				<Button {href}>
					{buttonLabel}
					<ArrowRight data-icon="inline-end" aria-hidden="true" />
				</Button>
			</div>

			<div
				class="overflow-hidden rounded-2xl border border-border/60 bg-secondary/60 p-2 md:col-span-5"
			>
				<img
					src={course?.thumbnail_url || courseCover}
					alt=""
					class="aspect-video w-full rounded-xl object-cover"
				/>
			</div>
		</div>
	</Card.Content>
</Card.Root>
