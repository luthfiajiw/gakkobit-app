<script lang="ts">
	import { resolve } from '$app/paths';
	import type { Pathname } from '$app/types';
	import BackLink from '$lib/components/back-link.svelte';
	import { withPracticeCourse } from '$lib/navigation/practice-library';
	import { tryGetSrsSummaryContext } from '$features/srs/presentation/contexts/srs-summary-context.svelte';
	import { Badge } from '$lib/components/ui/badge/index.js';
	import { Button } from '$lib/components/ui/button/index.js';
	import * as Card from '$lib/components/ui/card/index.js';
	import { cn } from '$lib/utils.js';
	import {
		BELAJAR_MODULES,
		isBelajarModuleActive,
		type BelajarModuleId
	} from '../models/belajar-modules.model';
	import {
		ArrowRight,
		BookOpenText,
		BookText,
		Clock,
		Headphones,
		Languages,
		Layers,
		Mic,
		PenTool
	} from '@lucide/svelte';

	const srsSummaryContext = tryGetSrsSummaryContext();
	import type {
		LearningPath,
		PracticeKind,
		PracticeLibrary
	} from '../../domain/entities/belajar-path.entity';
	import { pathActivities } from '../models/belajar-path.model';
	let {
		library = false,
		counts,
		path,
		enforced = false
	}: {
		library?: boolean;
		counts?: PracticeLibrary | null;
		path?: LearningPath;
		enforced?: boolean;
	} = $props();
	const kind = {
		kotoba: 'kotoba',
		kanji: 'kanji',
		bunpou: 'grammar',
		dokkai: 'reading',
		choukai: 'listening',
		shadowing: 'speaking'
	} satisfies Record<BelajarModuleId, PracticeKind>;
	const activities = $derived(path ? pathActivities(path) : []);
	const course = $derived(library && path ? path.course_id : null);
	const dueCount = $derived(srsSummaryContext?.dueCount ?? 0);

	const moduleIcons = {
		kotoba: Languages,
		kanji: PenTool,
		bunpou: BookText,
		dokkai: BookOpenText,
		choukai: Headphones,
		shadowing: Mic
	} satisfies Record<BelajarModuleId, typeof Languages>;
</script>

<div class={cn('mx-auto flex flex-col gap-6', library ? 'p-4 pb-6 sm:p-6 sm:pb-8' : 'px-4 py-6 sm:px-6 sm:py-8 lg:px-8')}>
	{#if course}
		<BackLink
			href={`${resolve('/belajar')}?course=${encodeURIComponent(course)}`}
			label="Kembali ke jalur belajar"
		/>
	{/if}
	<section class="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
		<div class={cn('flex flex-col', !library && 'gap-1.5')}>
			<h1
				class="text-2xl leading-snug font-bold tracking-tight text-balance text-foreground sm:text-3xl lg:text-4xl"
			>
				{library ? 'Latihan Saya' : 'Belajar'}
			</h1>
			<p class={cn('text-sm text-pretty text-muted-foreground sm:text-base', !library && 'max-w-2xl')}>
				Pilih modul pembelajaran bahasa Jepang sesuai fokus belajar Anda hari ini—dari kosakata dan
				kanji hingga tata bahasa, membaca, menyimak, dan pelafalan.
			</p>
		</div>

		<Button
			href={withPracticeCourse(resolve('/review'), course)}
			variant={dueCount > 0 ? 'default' : 'outline'}
			class="gap-2 self-start sm:self-auto"
		>
			<Layers class="size-4" aria-hidden="true" />
			{#if dueCount > 0}
				Review SRS ({dueCount} jatuh tempo)
			{:else}
				Buka Review SRS
			{/if}
			<ArrowRight class="size-4" aria-hidden="true" />
		</Button>
	</section>

	<section aria-label="Daftar modul belajar bahasa Jepang">
		<div class="grid grid-cols-1 gap-5 sm:grid-cols-2 xl:grid-cols-3">
			{#each BELAJAR_MODULES as module (module.id)}
				{@const Icon = moduleIcons[module.id]}
				{@const active = isBelajarModuleActive(module)}
				{@const count = counts?.[kind[module.id]]}
				{@const locked = enforced && counts != null && !count?.available}
				{@const first = activities.find((n) => n.type === kind[module.id] && n.status === 'locked')}
				<Card.Root class="h-full">
					<Card.Header>
						<div class="flex flex-wrap items-start justify-between gap-3">
							<div class="flex items-center gap-3">
								<div
									class={cn(
										'flex size-10 shrink-0 items-center justify-center rounded-xl border',
										module.accentClass,
										!active && 'opacity-80'
									)}
								>
									<Icon class="size-5" aria-hidden="true" />
								</div>
								<div class="flex flex-col">
									<span class="text-xs font-medium text-muted-foreground">
										{module.categoryLabel}
									</span>
									<h2 class="text-lg leading-snug font-bold text-card-foreground">
										{module.title}
									</h2>
								</div>
							</div>

							{#if active}
								<Badge
									variant="outline"
									class="border-emerald-200 bg-emerald-50 font-semibold text-emerald-700 dark:border-emerald-900 dark:bg-emerald-950/40 dark:text-emerald-300"
								>
									{locked
										? 'Belum terbuka'
										: counts
											? `${count?.available ?? 0} tersedia · ${count?.studied ?? 0} dipelajari`
											: module.statusLabel}
								</Badge>
							{:else}
								<Badge variant="outline" class="text-muted-foreground">
									<Clock aria-hidden="true" />
									{module.statusLabel}
								</Badge>
							{/if}
						</div>
					</Card.Header>

					<Card.Content class="flex flex-1 flex-col gap-4">
						<Card.Description class="text-pretty">
							{module.description}
						</Card.Description>

						<ul class="flex flex-wrap gap-1.5" aria-label={`Fitur ${module.title}`}>
							{#each module.highlights as highlight (highlight)}
								<li>
									<Badge variant="outline" class="text-muted-foreground">{highlight}</Badge>
								</li>
							{/each}
						</ul>
					</Card.Content>

					<Card.Footer class="justify-end">
						{#if locked && path}
							{#if first}<p class="mr-auto text-sm text-muted-foreground">
									Selesaikan {first.prerequisite.title}
								</p>{/if}
							<Button
								variant="outline"
								href={resolve(
									`/belajar?course=${path.course_id}${first ? `&aktivitas=${first.id}` : ''}` as Pathname
								)}
							>
								Lihat syarat
							</Button>
						{:else if active && module.href}
							<Button
								href={withPracticeCourse(resolve(module.href as Pathname), course)}
								class="w-full gap-2 sm:w-auto"
								aria-label={`Buka modul ${module.title}`}
							>
								{module.ctaLabel}
								<ArrowRight class="size-4" aria-hidden="true" />
							</Button>
						{:else}
							<Button
								type="button"
								variant="outline"
								disabled
								class="w-full cursor-not-allowed gap-2 sm:w-auto"
								aria-label={`${module.title} segera hadir`}
							>
								<Clock class="size-3.5" aria-hidden="true" />
								{module.ctaLabel}
							</Button>
						{/if}
					</Card.Footer>
				</Card.Root>
			{/each}
		</div>
	</section>
</div>
