<script lang="ts">
	import { Badge } from '$lib/components/ui/badge';
	import { Button } from '$lib/components/ui/button';
	import * as Card from '$lib/components/ui/card';
	import { cn } from '$lib/utils.js';
	import {
		CircleCheck as CheckCircle2Icon,
		ChevronDownIcon,
		ChevronRightIcon,
		CircleDotIcon,
		ClockIcon,
		LoaderCircle,
		LockIcon,
		CirclePlay as PlayCircleIcon
	} from '@lucide/svelte';
	import type { Module } from '../../domain/entities/course.entity';
	import { formatDuration, getModuleStatusLabel } from '$lib/course-format';

	interface Props {
		modules: Module[];
		activeModuleId: string | null;
		onSelectModule?: (courseModule: Module) => void;
		openingModuleId?: string | null;
		class?: string;
	}

	let {
		modules,
		activeModuleId,
		onSelectModule,
		openingModuleId = null,
		class: className = ''
	}: Props = $props();

	const initialModuleCount = 10;
	let isExpanded = $state(false);
	const hasMoreModules = $derived(modules.length > initialModuleCount);
	const visibleModules = $derived(
		hasMoreModules && !isExpanded ? modules.slice(0, initialModuleCount) : modules
	);
</script>

<Card.Root class={`flex h-full w-full flex-col justify-between ${className}`}>
	<Card.Header class="border-b">
		<Card.Title>Daftar Modul</Card.Title>
	</Card.Header>

	<Card.Content class="@container flex flex-1 flex-col gap-2.5">
		{#if modules.length === 0}
			<p class="p-8 text-center text-sm text-dusk-500 dark:text-dusk-400">
				Belum ada modul pada kursus ini.
			</p>
		{:else}
			{#each visibleModules as courseModule, index (courseModule.id)}
				{@const isActive = activeModuleId === courseModule.id}
				{@const isOpening = openingModuleId === courseModule.id}
				<button
					type="button"
					disabled={courseModule.status === 'locked' || Boolean(openingModuleId)}
					aria-current={isActive ? 'step' : undefined}
					onclick={() => onSelectModule?.(courseModule)}
					class={cn(
						'grid w-full grid-cols-[2rem_minmax(0,1fr)_1.25rem] items-center gap-x-3 gap-y-2 rounded-xl border px-4 py-3 text-left transition-colors focus-visible:ring-2 focus-visible:ring-dusk-500 focus-visible:ring-offset-2 focus-visible:outline-none enabled:cursor-pointer disabled:cursor-not-allowed @2xl:grid-cols-[2rem_minmax(0,1fr)_auto_1.25rem] @2xl:gap-x-6 @2xl:px-6',
						isActive
							? 'border-dusk-500 bg-dusk-50/80 shadow-sm shadow-dusk-500/15 dark:border-dusk-500 dark:bg-dusk-950/30'
							: 'border-dusk-200/70 bg-dusk-50/40 enabled:hover:border-dusk-300 enabled:hover:bg-dusk-50 dark:border-dusk-800 dark:bg-dusk-900/40 dark:enabled:hover:border-dusk-700 dark:enabled:hover:bg-dusk-800/50'
					)}
				>
					<span
						class={cn(
							'flex size-8 items-center justify-center rounded-full text-base font-bold',
							isActive
								? 'bg-primary text-primary-foreground shadow-xs'
								: 'bg-dusk-200/80 text-dusk-700 dark:bg-dusk-800 dark:text-dusk-300'
						)}
					>
						{index + 1}
					</span>
					<div class="min-w-0 space-y-0.5">
						<h3 class="text-base leading-5 font-bold text-dusk-950 dark:text-dusk-100">
							{courseModule.title}
						</h3>
						<p
							class="line-clamp-2 text-sm leading-5 text-dusk-500 @2xl:line-clamp-1 dark:text-dusk-400"
						>
							{courseModule.description}
						</p>
					</div>

					<div
						class="col-span-2 col-start-2 row-start-2 flex flex-wrap items-center gap-3 @2xl:col-span-1 @2xl:col-start-3 @2xl:row-start-1 @2xl:flex-nowrap @2xl:gap-5"
					>
						<Badge
							variant="outline"
							class={cn('h-8 gap-2 px-3 font-medium [&>svg]:size-3.5!', {
								'border-emerald-200 bg-emerald-50 text-emerald-600 dark:border-emerald-800 dark:bg-emerald-950/50 dark:text-emerald-400':
									courseModule.status === 'completed',
								'border-dusk-300 bg-dusk-50 text-dusk-500 dark:border-dusk-800 dark:bg-dusk-950/50 dark:text-dusk-400':
									courseModule.status === 'in_progress',
								'border-dusk-200/70 text-dusk-500 dark:border-dusk-700 dark:text-dusk-400':
									courseModule.status === 'locked' || courseModule.status === 'unlocked'
							})}
						>
							{#if courseModule.status === 'completed'}
								<CheckCircle2Icon aria-hidden="true" />
							{:else if courseModule.status === 'locked'}
								<LockIcon aria-hidden="true" />
							{:else if courseModule.status === 'in_progress'}
								<CircleDotIcon aria-hidden="true" />
							{:else}
								<PlayCircleIcon aria-hidden="true" />
							{/if}
							{getModuleStatusLabel(courseModule.status)}
						</Badge>
						<span
							class="flex items-center gap-2 text-sm whitespace-nowrap text-dusk-500 dark:text-dusk-400"
						>
							<ClockIcon class="size-4 shrink-0" aria-hidden="true" />
							{formatDuration(courseModule.estimated_minutes)}
						</span>
					</div>
					{#if isOpening}
						<LoaderCircle
							class="col-start-3 row-start-1 size-5 animate-spin text-dusk-500 @2xl:col-start-4 dark:text-dusk-400"
							aria-hidden="true"
						/>
					{:else}
						<ChevronRightIcon
							class="col-start-3 row-start-1 size-5 text-dusk-500 @2xl:col-start-4 dark:text-dusk-400"
							aria-hidden="true"
						/>
					{/if}
				</button>
			{/each}
			{#if hasMoreModules}
				<Button
					type="button"
					variant="ghost"
					class="mt-2 w-full"
					aria-expanded={isExpanded}
					onclick={() => (isExpanded = !isExpanded)}
				>
					{isExpanded ? 'Sembunyikan' : 'Lihat Selengkapnya'}
					<ChevronDownIcon class={isExpanded ? 'rotate-180' : undefined} aria-hidden="true" />
				</Button>
			{/if}
		{/if}
	</Card.Content>
</Card.Root>
