<script lang="ts">
	import { resolve } from '$app/paths';
	import type { Pathname } from '$app/types';
	import { tryGetSrsSummaryContext } from '$features/srs/presentation/contexts/srs-summary-context';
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
		PenTool,
		Sparkles
	} from 'lucide-svelte';

	const srsSummaryContext = tryGetSrsSummaryContext();
	const dueCount = $derived(srsSummaryContext?.dueCount ?? 0);

	const moduleIcons = {
		kotoba: Languages,
		kanji: PenTool,
		bunpou: BookText,
		dokkai: BookOpenText,
		choukai: Headphones,
		shadowing: Mic
	} satisfies Record<BelajarModuleId, typeof Languages>;

	const activeCount = BELAJAR_MODULES.filter(isBelajarModuleActive).length;
</script>

<div class="mx-auto flex flex-col gap-6 px-4 py-6 sm:px-6 sm:py-8 lg:px-8">
	<section class="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
		<div class="flex flex-col gap-1.5">
			<div class="flex flex-wrap items-center gap-2">
				<Badge variant="secondary" class="h-auto gap-1.5 px-3 py-1 text-xs font-semibold">
					<Sparkles class="size-3.5 text-primary" aria-hidden="true" />
					Hub Pembelajaran Bahasa Jepang
				</Badge>
				<span class="text-xs font-medium text-muted-foreground">
					{activeCount} dari {BELAJAR_MODULES.length} modul aktif
				</span>
			</div>
			<h1
				class="text-2xl leading-snug font-bold tracking-tight text-balance text-foreground sm:text-3xl lg:text-4xl"
			>
				Belajar
			</h1>
			<p class="max-w-2xl text-sm text-pretty text-muted-foreground sm:text-base">
				Pilih modul pembelajaran bahasa Jepang sesuai fokus belajar Anda hari ini—dari kosakata dan
				kanji hingga tata bahasa, membaca, menyimak, dan pelafalan.
			</p>
		</div>

		<Button href={resolve('/review')} variant={dueCount > 0 ? 'default' : 'outline'} class="gap-2 self-start sm:self-auto">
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
				<Card.Root
					class={cn(
						'relative flex h-full flex-col justify-between overflow-hidden transition-all',
						active
							? 'border-primary/30 hover:-translate-y-0.5 hover:border-primary/50 hover:shadow-md'
							: 'border-dashed bg-card/75'
					)}
				>
					<Card.Content class="flex flex-col gap-4 pt-6">
						<div class="flex items-start justify-between gap-3">
							<div class="flex items-center gap-3">
								<div
									class={cn(
										'flex size-11 shrink-0 items-center justify-center rounded-xl border',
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
									<div class="flex items-baseline gap-2">
										<h2 class="text-xl font-bold tracking-tight text-foreground">
											{module.title}
										</h2>
										<span
											class="text-sm font-medium text-muted-foreground/80"
											lang="ja"
											aria-hidden="true"
										>
											{module.japaneseTitle}
										</span>
									</div>
								</div>
							</div>

							{#if active}
								<Badge
									variant="outline"
									class="shrink-0 border-emerald-200 bg-emerald-50 text-[11px] font-semibold text-emerald-700 dark:border-emerald-900 dark:bg-emerald-950/40 dark:text-emerald-300"
								>
									{module.statusLabel}
								</Badge>
							{:else}
								<Badge
									variant="outline"
									class="shrink-0 gap-1 border-border bg-muted/60 text-[11px] font-medium text-muted-foreground"
								>
									<Clock class="size-3" aria-hidden="true" />
									{module.statusLabel}
								</Badge>
							{/if}
						</div>

						<p
							class={cn(
								'text-sm leading-relaxed text-pretty',
								active ? 'text-muted-foreground' : 'text-muted-foreground/85'
							)}
						>
							{module.description}
						</p>

						<ul class="flex flex-wrap gap-1.5" aria-label={`Fitur ${module.title}`}>
							{#each module.highlights as highlight (highlight)}
								<li
									class="rounded-md bg-muted/70 px-2 py-0.5 text-[11px] font-medium text-muted-foreground"
								>
									{highlight}
								</li>
							{/each}
						</ul>
					</Card.Content>

					<Card.Footer class="flex items-center justify-end border-t border-border/50 bg-muted/20 py-4">
						{#if active && module.href}
							<Button
								href={resolve(module.href as Pathname)}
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
