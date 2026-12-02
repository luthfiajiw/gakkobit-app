<script lang="ts">
	import { Badge } from '$lib/components/ui/badge';
	import { Button } from '$lib/components/ui/button';
	import * as Card from '$lib/components/ui/card';
	import { Separator } from '$lib/components/ui/separator';
	import { cn } from '$lib/utils';
	import {
		ArrowRightIcon,
		BookOpenIcon,
		BookOpenTextIcon,
		CheckCircle2Icon,
		ClockIcon,
		LanguagesIcon,
		LockIcon
	} from 'lucide-svelte';
	import type { Course } from '../../domain/entities/course.entity';

	type Props = Course & {
		/** Enrollment status */
		isEnrolled?: boolean;
		class?: string;
	};

	let {
		id,
		slug,
		level,
		title,
		description,
		total_minutes: totalMinutes,
		total_lessons: totalLessons,
		thumbnail_url: coverImage,
		isEnrolled = false,
		class: className = ''
	}: Props = $props();

	const isUnavailable = $derived(!slug);
	const formattedHours = $derived.by(() => {
		if (totalMinutes > 0 && totalMinutes < 60) return `${totalMinutes} Menit`;
		const hours = Math.round((totalMinutes / 60) * 10) / 10;
		return `${hours} Jam`;
	});
	const formattedLessons = $derived(
		typeof totalLessons === 'number' ? `${totalLessons} Materi` : totalLessons
	);
</script>

<Card.Root class={cn('h-full justify-between', className)}>
	<Card.Content class="flex flex-col gap-4">
		{#if coverImage}
			<div class="w-full overflow-hidden rounded-xl border border-border/60 bg-secondary/60 p-1.5">
				<img
					src={coverImage}
					alt={title}
					class="h-48 w-full rounded-lg object-cover transition-transform duration-500 group-hover/card:scale-105"
				/>
			</div>
		{:else}
			<div
				class="course-tile-placeholder flex h-48 w-full flex-col items-center justify-center gap-2 rounded-xl border border-border/60 bg-secondary/70 p-4"
			>
				<span
					class="inline-flex size-12 items-center justify-center rounded-full bg-background text-primary shadow-xs"
				>
					<LanguagesIcon class="size-6" aria-hidden="true" />
				</span>
				<span class="text-xs font-semibold text-primary">
					{level.name || `Level ${level.code}`}
				</span>
			</div>
		{/if}

		<div class="flex items-center justify-between gap-2">
			<Badge
				variant={isUnavailable ? 'secondary' : 'default'}
				class="h-auto px-3 py-1 text-xs font-bold"
			>
				{level.code}
			</Badge>

			{#if isEnrolled}
				<Badge
					variant="outline"
					class="h-auto gap-1 border-emerald-300 bg-emerald-100/80 px-2.5 py-1 text-xs font-semibold text-emerald-900 dark:border-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-200"
				>
					<CheckCircle2Icon
						class="size-3.5 text-emerald-700 dark:text-emerald-400"
						aria-hidden="true"
					/>
					Sedang Dipelajari
				</Badge>
			{:else if isUnavailable}
				<Badge
					variant="secondary"
					class="h-auto gap-1 px-2.5 py-1 text-xs font-semibold text-muted-foreground"
				>
					<LockIcon class="size-3.5" aria-hidden="true" />
					Segera Hadir
				</Badge>
			{/if}
		</div>

		<header class="flex flex-col gap-1.5">
			<Card.Title role="heading" aria-level={3} class="text-lg font-bold tracking-tight">
				{title}
			</Card.Title>
			<Card.Description class="line-clamp-3 text-pretty">
				{description}
			</Card.Description>
		</header>
	</Card.Content>

	<Card.Footer class="flex-col items-stretch gap-4">
		<Separator class="h-px w-full" orientation="horizontal" />

		<div class="flex flex-wrap items-center gap-4 text-xs font-medium text-muted-foreground">
			<div class="flex items-center gap-1.5">
				<ClockIcon class="size-4 text-primary" aria-hidden="true" />
				<span class="tabular-nums">{formattedHours}</span>
			</div>
			<div class="flex items-center gap-1.5">
				<BookOpenIcon class="size-4 text-primary" aria-hidden="true" />
				<span class="tabular-nums">{formattedLessons}</span>
			</div>
		</div>

		{#if isUnavailable}
			<Button type="button" variant="secondary" disabled class="w-full">Segera Hadir</Button>
		{:else}
			<Button href={`/courses/${id}`} variant={isEnrolled ? 'secondary' : 'default'} class="w-full">
				{isEnrolled ? 'Terdaftar' : 'Lihat Detail'}
				<ArrowRightIcon data-icon="inline-end" aria-hidden="true" />
			</Button>
		{/if}
	</Card.Footer>
</Card.Root>

<style>
	.course-tile-placeholder {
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
