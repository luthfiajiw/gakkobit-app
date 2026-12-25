<script lang="ts">
	import { goto } from '$app/navigation';
	import { resolve } from '$app/paths';
	import { Button } from '$lib/components/ui/button';
	import * as Card from '$lib/components/ui/card';
	import { ArrowLeftIcon, ArrowRightIcon, ListChecksIcon } from '@lucide/svelte';
	import type { PathSummary } from '$features/belajar/domain/entities/belajar-path.entity';
	import type { CourseDetail, Module } from '../../domain/entities/course.entity';
	import CourseDetailActiveModuleCard from '../components/course-detail-active-module-card.svelte';
	import CourseDetailHeaderCard from '../components/course-detail-header-card.svelte';
	import CourseDetailModuleList from '../components/course-detail-module-list.svelte';
	import CourseDetailMotivationBanner from '../components/course-detail-motivation-banner.svelte';
	import CourseDetailProgressCard from '../components/course-detail-progress-card.svelte';
	import { getCourseLearningContext } from '../contexts/course-learning-context.svelte';
	import { updateModuleProgressUseCase } from '$dependencies/course.dependency';

	interface Props {
		course: CourseDetail | null;
		errorMessage?: string | null;
		practiceStats?: PathSummary | null;
	}

	let { course, errorMessage = null, practiceStats = null }: Props = $props();
	const courseLearning = getCourseLearningContext();

	const modules = $derived(course?.modules ?? []);
	const requiredCount = $derived(course?.progress?.mandatory_modules ?? modules.length);
	const completedCount = $derived(
		course?.progress?.completed_mandatory_modules ??
			modules.filter((courseModule) => courseModule.status === 'completed').length
	);
	const progressPercentage = $derived(
		course?.progress?.completion_percentage ??
			(requiredCount === 0 ? 0 : Math.round((completedCount / requiredCount) * 100))
	);
	const isAllCompleted = $derived(
		course?.progress?.is_completed ?? (requiredCount > 0 && completedCount === requiredCount)
	);
	const nextModule = $derived(
		modules.find((courseModule) => courseModule.status === 'in_progress') ??
			modules.find((courseModule) => courseModule.status === 'unlocked' && courseModule.is_entry) ??
			modules.find((courseModule) => courseModule.status === 'unlocked') ??
			null
	);
	let progressError = $state<string | null>(null);
	let openingModuleId = $state<string | null>(null);
	const isOpeningLessons = $derived(openingModuleId !== null);

	async function openLessons(): Promise<void> {
		if (!course || !nextModule || nextModule.status === 'locked' || openingModuleId !== null)
			return;
		const courseId = course.id;
		const moduleId = nextModule.id;
		const shouldStartModule = nextModule.status === 'unlocked';
		const lessonUrl = resolve(`/courses/${courseId}/lessons`);

		progressError = null;
		openingModuleId = moduleId;

		try {
			if (shouldStartModule) {
				const result = await updateModuleProgressUseCase.exec(courseId, moduleId, {
					status: 'in_progress'
				});

				if (!result.success) {
					throw new Error(result.message);
				}
			}

			courseLearning.select(course, nextModule);
			await goto(lessonUrl);
		} catch (error) {
			progressError = error instanceof Error ? error.message : 'Gagal membuka materi.';
			openingModuleId = null;
		}
	}

	async function openModuleLessons(targetModule: Module): Promise<void> {
		if (!course || targetModule.status === 'locked' || openingModuleId !== null) return;
		const lessonUrl = resolve(`/courses/${course.id}/lessons`);

		progressError = null;
		openingModuleId = targetModule.id;

		try {
			courseLearning.select(course, targetModule, { preferFirstLesson: true });
			await goto(lessonUrl);
		} catch (error) {
			progressError = error instanceof Error ? error.message : 'Gagal membuka materi.';
			openingModuleId = null;
		}
	}
</script>

<svelte:head>
	<title>{course?.title ?? 'Kursus'} - Gakkobit</title>
	<meta name="description" content={course?.description ?? 'Detail kursus'} />
</svelte:head>

<div class="space-y-6 p-4 pb-6 sm:p-6 sm:pb-8">
	<Button variant="outline" size="icon" type="button" onclick={() => window.history.back()}>
		<ArrowLeftIcon />
	</Button>

	{#if errorMessage || !course}
		<Card.Root>
			<Card.Content class="py-10 text-center">
				<p class="font-semibold text-dusk-900 dark:text-dusk-100">Detail kursus tidak tersedia</p>
				<p class="mt-1 text-sm text-red-600 dark:text-red-400">
					{errorMessage ?? 'Data kursus tidak ditemukan.'}
				</p>
				<Button class="mt-5" type="button" onclick={() => goto(resolve('/courses'))}>
					Kembali ke daftar kursus
				</Button>
			</Card.Content>
		</Card.Root>
	{:else}
		<div class="grid grid-cols-1 items-stretch gap-6 lg:grid-cols-12">
			{#if progressError}
				<p class="text-sm text-red-600 lg:col-span-12 dark:text-red-400">{progressError}</p>
			{/if}
			<div class="flex lg:col-span-9">
				<CourseDetailHeaderCard {course} />
			</div>

			<div class="flex lg:col-span-3">
				<CourseDetailProgressCard
					{course}
					{completedCount}
					totalModules={requiredCount}
					{progressPercentage}
				/>
			</div>

			<div class="flex lg:col-span-9">
				<div class="flex w-full flex-col gap-6">
					{#key course.id}
						<CourseDetailModuleList
							{modules}
							activeModuleId={nextModule?.id ?? null}
							onSelectModule={openModuleLessons}
							{openingModuleId}
						/>
					{/key}
					{#if course.progress?.is_completed}
						<div class="rounded-xl border bg-card p-5">
							<h2 class="font-semibold">Sertifikat kursus tersedia</h2>
							{#if course.progress.optional_modules > 0}
								<p class="mb-3 text-sm text-muted-foreground">
									{course.progress.completed_optional_modules}/{course.progress.optional_modules} modul
									pengayaan selesai
								</p>
							{/if}
							<Button
								class="mt-2"
								href={resolve('/certificates') + '?course=' + encodeURIComponent(course.id)}
							>
								Buat atau lihat sertifikat
							</Button>
						</div>
					{/if}
				</div>
			</div>

			<div class="flex flex-col gap-6 lg:col-span-3">
				{#if practiceStats}
					<Card.Root role="region" aria-labelledby="course-practice-title">
						<Card.Header>
							<Card.Title class="flex items-center gap-3 font-semibold">
								<ListChecksIcon class="size-4 shrink-0 text-dusk-500" aria-hidden="true" />
								<h2 id="course-practice-title">Latihan Opsional</h2>
							</Card.Title>
						</Card.Header>
						<Card.Content class="space-y-4">
							<dl class="space-y-2 text-sm">
								<div class="flex justify-between gap-2">
									<dt class="text-muted-foreground">Latihan selesai</dt>
									<dd class="shrink-0 font-semibold tabular-nums">
										{practiceStats.completed_activities}/{practiceStats.total_activities}
									</dd>
								</div>
								<div class="flex justify-between gap-2">
									<dt class="text-muted-foreground">Latihan terbuka</dt>
									<dd class="shrink-0 font-semibold tabular-nums">
										{practiceStats.unlocked_activities}
									</dd>
								</div>
								{#if practiceStats.estimated_minutes > 0}
									<div class="flex justify-between gap-2">
										<dt class="text-muted-foreground">Estimasi durasi</dt>
										<dd class="shrink-0 font-semibold tabular-nums">
											{practiceStats.estimated_minutes} menit
										</dd>
									</div>
								{/if}
							</dl>
							<a
								class="inline-flex items-center gap-2 text-sm font-bold text-primary-ink hover:underline"
								href={resolve('/belajar') + '?course=' + encodeURIComponent(course.id)}
							>
								<span>Buka Jalur Belajar</span>
								<ArrowRightIcon class="size-4 shrink-0" aria-hidden="true" />
							</a>
						</Card.Content>
					</Card.Root>
				{/if}

				<CourseDetailActiveModuleCard
					activeModule={nextModule}
					onOpenLessons={openLessons}
					{isOpeningLessons}
					{isAllCompleted}
					{completedCount}
					totalModules={requiredCount}
					onBrowseCourses={() => goto(resolve('/courses'))}
				/>
			</div>
		</div>
	{/if}
</div>
