<script lang="ts">
	import { Badge } from '$lib/components/ui/badge';
	import { Button } from '$lib/components/ui/button';
	import * as Card from '$lib/components/ui/card';
	import {
		ArrowRightIcon,
		CircleCheck as CheckCircle2Icon,
		ClockIcon,
		SparklesIcon,
		TrophyIcon
	} from '@lucide/svelte';
	import type { Module } from '../../domain/entities/course.entity';
	import { formatDuration } from '$lib/course-format';

	interface Props {
		activeModule: Module | null;
		onOpenLessons: () => void;
		isOpeningLessons?: boolean;
		isAllCompleted?: boolean;
		completedCount?: number;
		totalModules?: number;
		onBrowseCourses?: () => void;
		class?: string;
	}

	let {
		activeModule,
		onOpenLessons,
		isOpeningLessons = false,
		isAllCompleted = false,
		completedCount = 0,
		totalModules = 0,
		onBrowseCourses,
		class: className = ''
	}: Props = $props();
</script>

<Card.Root class={`flex w-full flex-col justify-between ${className}`}>
	<Card.Content class="flex h-full flex-col justify-between">
		{#if isAllCompleted}
			<div class="flex flex-col items-center space-y-4 py-2 text-center">
				<div
					class="relative flex size-16 items-center justify-center rounded-full bg-emerald-100 text-emerald-600 dark:bg-emerald-950/60 dark:text-emerald-400"
				>
					<TrophyIcon class="size-8" aria-hidden="true" />
					<span
						class="absolute -top-1 -right-1 flex size-6 items-center justify-center rounded-full border-2 border-card bg-amber-100 text-amber-600 dark:bg-amber-950/80 dark:text-amber-400"
					>
						<SparklesIcon class="size-3.5" aria-hidden="true" />
					</span>
				</div>

				<Badge
					variant="outline"
					class="border-emerald-200 bg-emerald-50 font-semibold text-emerald-700 dark:border-emerald-800 dark:bg-emerald-950/50 dark:text-emerald-300"
				>
					Kursus Selesai
				</Badge>

				<div class="space-y-1.5">
					<Card.Title class="text-xl font-extrabold text-dusk-950 dark:text-dusk-50">
						Selamat!
					</Card.Title>
					<Card.Description class="leading-relaxed">
						Kamu sudah menyelesaikan semua modul pada kursus ini. Terus jaga semangat belajarmu!
					</Card.Description>
				</div>

				<div
					class="inline-flex items-center gap-2 rounded-full border border-emerald-200/80 bg-emerald-50/70 px-3 py-1.5 text-xs font-semibold text-emerald-700 dark:border-emerald-800/70 dark:bg-emerald-950/40 dark:text-emerald-300"
				>
					<CheckCircle2Icon class="size-3.5 shrink-0" aria-hidden="true" />
					<span>{completedCount}/{totalModules} Modul Selesai</span>
				</div>
			</div>

			{#if onBrowseCourses}
				<div class="pt-5">
					<Button type="button" variant="outline" class="w-full" onclick={onBrowseCourses}>
						Jelajahi Kursus Lain
						<ArrowRightIcon class="ml-1.5 size-4" />
					</Button>
				</div>
			{/if}
		{:else if activeModule}
			<div class="space-y-4">
				<Badge
					variant="secondary"
					class="border-none bg-dusk-100 font-semibold text-dusk-700 dark:bg-dusk-950/60 dark:text-dusk-300"
				>
					{activeModule.status === 'in_progress' ? 'Lanjutkan' : 'Berikutnya'}
				</Badge>
				<div>
					<Card.Title class="text-2xl">
						{activeModule.title}
					</Card.Title>
					<Card.Description class="mt-2">
						{activeModule.description}
					</Card.Description>
				</div>
			</div>
			<div class="flex flex-wrap items-center justify-between gap-4 pt-6 pb-1">
				<div class="flex items-center gap-2 text-muted-foreground">
					<ClockIcon class="size-4" />
					<span class="text-sm font-medium">
						{formatDuration(activeModule.estimated_minutes)}
					</span>
				</div>
				<Button
					type="button"
					onclick={onOpenLessons}
					disabled={isOpeningLessons}
					isLoading={isOpeningLessons}
				>
					{isOpeningLessons
						? 'Membuka...'
						: activeModule.status === 'in_progress'
							? 'Lanjut Belajar'
							: 'Mulai Belajar'}
					<ArrowRightIcon class="ml-1.5 size-4" />
				</Button>
			</div>
		{:else}
			<p class="py-8 text-center text-sm text-dusk-500 dark:text-dusk-400">
				Belum ada modul yang dapat dipelajari.
			</p>
		{/if}
	</Card.Content>
</Card.Root>
