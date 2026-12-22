<script lang="ts">
	import { resolve } from '$app/paths';
	import type { Pathname } from '$app/types';
	import CourseDetailView from '$features/course/presentation/views/course-detail-view.svelte';
	import type { PageProps } from './$types';

	let { data }: PageProps = $props();
</script>

<svelte:head>
	<title>{data.course?.title ?? 'Detail Kursus'} - Gakkobit</title>
	<meta name="description" content={data.course?.description ?? 'Detail Kursus Gakkobit'} />
</svelte:head>

{#if data.course && data.stats}
	<div
		class="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-2 px-6 pt-5 text-sm"
	>
		<span>
			{data.stats.completed_activities}/{data.stats.total_activities} latihan opsional · {data.stats
				.unlocked_activities} terbuka · {data.stats.estimated_minutes} menit latihan
		</span>
		<a
			class="font-bold text-primary-ink"
			href={resolve(`/belajar?course=${data.course.id}` as Pathname)}
		>
			Buka Jalur Belajar →
		</a>
	</div>
{/if}
<CourseDetailView course={data.course} errorMessage={data.courseError} />
