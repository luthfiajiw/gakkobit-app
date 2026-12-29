<script lang="ts">
	import { Badge } from '$lib/components/ui/badge';
	import * as Card from '$lib/components/ui/card';
	import { CircleExclamationPoint as AlertCircleIcon } from '@lucide/svelte';
	import type { Course } from '../../domain/entities/course.entity';
	import type { DashboardCourseResume } from '$features/dashboard/presentation/server/dashboard-course-resume';
	import LearningPageHeader from '$lib/components/learning-page-header.svelte';
	import CourseProgressCard from '../components/course-progress-card.svelte';
	import CourseTile from '../components/course-tile.svelte';

	interface Props {
		courses: Course[];
		resume: DashboardCourseResume;
		errorMessage?: string | null;
	}

	let { courses, resume, errorMessage = null }: Props = $props();
</script>

<div class="@container mx-auto flex flex-col gap-6 p-4 pb-6 sm:p-6 sm:pb-8">
	<LearningPageHeader title="Kursus">
		Pilih level JLPT yang sesuai dengan kemampuanmu dan pelajari materinya secara bertahap.
	</LearningPageHeader>
	<section
		class="grid items-start gap-x-6 gap-y-5 @3xl:grid-cols-[minmax(0,2fr)_minmax(18rem,1fr)]"
		aria-labelledby="course-list-heading"
	>
		<aside class="min-w-0 @3xl:col-start-2 @3xl:row-start-2">
			<CourseProgressCard {resume} />
		</aside>
		<div class="flex flex-wrap items-center justify-between gap-3 @3xl:col-span-2">
			<div class="flex items-center gap-3">
				<h2
					id="course-list-heading"
					class="text-xl font-bold tracking-tight text-foreground sm:text-[22px]"
				>
					Daftar Kursus
				</h2>
				{#if courses.length > 0}
					<Badge variant="secondary" class="h-auto px-3 py-1 text-xs font-semibold tabular-nums">
						{courses.length} Level JLPT
					</Badge>
				{/if}
			</div>
			<span class="text-xs text-muted-foreground">Disusun bertahap sesuai standar JLPT</span>
		</div>
		<div class="@container min-w-0">
			{#if errorMessage}
				<div
					class="flex items-center gap-3 rounded-xl border border-destructive/40 bg-destructive/10 p-4 text-sm text-destructive"
					role="alert"
				>
					<AlertCircleIcon class="size-5 shrink-0" aria-hidden="true" />
					<p>{errorMessage}</p>
				</div>
			{:else if courses.length === 0}
				<Card.Root>
					<Card.Content class="py-10 text-center">
						<Card.Description>Belum ada kursus yang tersedia.</Card.Description>
					</Card.Content>
				</Card.Root>
			{:else}
				<div class="grid grid-cols-1 gap-6 @2xl:grid-cols-2">
					{#each courses as course (course.id)}
						<CourseTile {...course} />
					{/each}
				</div>
			{/if}
		</div>
	</section>
</div>
