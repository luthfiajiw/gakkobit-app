<script lang="ts">
	import { viewportReveal } from '$lib/actions/viewport-reveal';
	import * as Accordion from '$lib/components/ui/accordion';
	import type { PricingDetail } from '../../domain/entities/landing-pricing.entity';
	import ChevronDown from '@lucide/svelte/icons/chevron-down';
	import { formatDuration } from '$lib/course-format';

	let { detail }: { detail: PricingDetail } = $props();
	const modules = $derived(detail.modules ?? []);
	const totalMinutes = $derived(
		modules.reduce((total, item) => total + (item.estimated_minutes || 0), 0)
	);
	const initialLimit = 4;
	let showAll = $state(false);
	const visibleModules = $derived(
		showAll || modules.length <= initialLimit ? modules : modules.slice(0, initialLimit)
	);

	function formatLessonTitle(moduleIndex: number, lessonIndex: number, title: string) {
		const trimmed = title.trim();
		return /^\d+(\.\d+)*\s+/.test(trimmed) ? trimmed : `${moduleIndex}.${lessonIndex} ${trimmed}`;
	}
</script>

<section class="landing-reveal min-w-0" use:viewportReveal={{ once: true }}>
	<h2 class="text-3xl font-extrabold tracking-tight sm:text-4xl">
		Rute <span class="text-primary">belajarmu</span>
	</h2>
	<p class="mt-3 mb-6 text-sm font-medium text-muted-foreground sm:text-base">
		{detail.total_modules} modul · {detail.total_lessons} pelajaran{totalMinutes > 0
			? ` · ${formatDuration(totalMinutes)}`
			: ''}
	</p>
	{#if modules.length}
		<Accordion.Root type="multiple">
			{#each visibleModules as module, index (module.id)}
				<Accordion.Item value={module.id}>
					<Accordion.Trigger class="min-w-0 py-5">
						<span class="flex min-w-0 items-center gap-4">
							<span
								class="grid size-10 shrink-0 place-items-center rounded-full bg-(--landing-gold) text-base font-extrabold"
							>
								{index + 1}
							</span>
							<span>
								<span class="block text-base font-bold sm:text-lg">{module.title}</span>
								<span class="mt-1 block text-sm text-muted-foreground">
									{module.lesson_count} pelajaran · {module.estimated_minutes > 0
										? formatDuration(module.estimated_minutes)
										: 'Pelajaran Mandiri'}
								</span>
							</span>
						</span>
					</Accordion.Trigger>
					<Accordion.Content class="pr-3 pb-5 sm:pl-14">
						{#if module.description}
							<p class="mb-3 leading-relaxed text-muted-foreground">{module.description}</p>
						{/if}
						{#if module.lessons?.length}
							<ol
								class="flex flex-col gap-2 border-l-2 border-dashed border-(--landing-gold) pl-4 font-medium"
							>
								{#each module.lessons as lesson, lessonIndex (lesson.id)}
									<li>{formatLessonTitle(index + 1, lessonIndex + 1, lesson.title)}</li>
								{/each}
							</ol>
						{:else}
							<p class="text-muted-foreground">
								Belum ada pelajaran yang dipublikasikan di modul ini.
							</p>
						{/if}
					</Accordion.Content>
				</Accordion.Item>
			{/each}
		</Accordion.Root>
		{#if modules.length > visibleModules.length}
			<button
				type="button"
				class="mt-5 inline-flex items-center gap-2 rounded-full border-2 border-primary px-5 py-3 text-sm font-bold text-primary hover:bg-primary hover:text-primary-foreground"
				onclick={() => (showAll = true)}
			>
				Lihat {modules.length - initialLimit} modul lainnya <ChevronDown
					class="size-4"
					aria-hidden="true"
				/>
			</button>
		{/if}
	{:else}
		<p class="text-muted-foreground">Belum ada modul yang diterbitkan untuk level ini.</p>
	{/if}
</section>
