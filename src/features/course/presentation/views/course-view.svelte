<script lang="ts">
	import { Badge } from '$lib/components/ui/badge';
	import * as Card from '$lib/components/ui/card';
	import { CircleExclamationPoint as AlertCircleIcon } from '@lucide/svelte';
	import type { Course } from '../../domain/entities/course.entity';
	import CourseHeroBanner from '../components/course-hero-banner.svelte';
	import CourseProgressCard from '../components/course-progress-card.svelte';
	import CourseTile from '../components/course-tile.svelte';

	interface Props {
		courses: Course[];
		errorMessage?: string | null;
	}

	let { courses, errorMessage = null }: Props = $props();

	const firstAvailableCourse = $derived(courses.find((course) => Boolean(course.slug)) ?? null);
	const continueHref = $derived(
		firstAvailableCourse ? `/courses/${firstAvailableCourse.id}` : null
	);
</script>

<div class="mx-auto flex flex-col gap-8 px-4 py-6 sm:px-6 sm:py-8 lg:px-8">
	<!-- Top 12-Column Hero & Progress Split -->
	<section class="grid grid-cols-1 items-stretch gap-6 lg:grid-cols-12">
		<div class="flex lg:col-span-8">
			<CourseHeroBanner class="w-full" />
		</div>
		<aside class="flex lg:col-span-4">
			<CourseProgressCard class="h-full w-full" {continueHref} />
		</aside>
	</section>

	<!-- Daftar Kursus Section -->
	<section class="flex flex-col gap-5" aria-labelledby="course-list-heading">
		<div class="flex flex-wrap items-center justify-between gap-3">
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
			<div class="grid grid-cols-1 items-stretch gap-6 md:grid-cols-2 lg:grid-cols-3">
				{#each courses as course (course.id)}
					<CourseTile {...course} />
				{/each}
			</div>
		{/if}
	</section>
</div>
