<script lang="ts">
	import { Badge } from '$lib/components/ui/badge/index.js';
	import * as Card from '$lib/components/ui/card/index.js';
	import { Separator } from '$lib/components/ui/separator/index.js';
	import type {
		SrsJlptMasteryLevel,
		SrsStats
	} from '$features/srs/domain/entities/srs.entity';
	import { cn } from '$lib/utils.js';
	import { GraduationCap } from 'lucide-svelte';

	interface Props {
		stats: SrsStats | null;
	}

	const CANONICAL_LEVELS = ['N5', 'N4', 'N3', 'N2', 'N1'] as const;

	let { stats }: Props = $props();

	const rows = $derived.by<SrsJlptMasteryLevel[]>(() => {
		const byCode = new Map<string, SrsJlptMasteryLevel>();
		for (const item of stats?.mastery_by_level ?? []) {
			byCode.set(item.level_code.toUpperCase(), item);
		}
		return CANONICAL_LEVELS.map(
			(code) =>
				byCode.get(code) ?? {
					level_code: code,
					total_vocab: 0,
					enrolled_vocab: 0,
					learning_vocab: 0,
					mastered_vocab: 0
				}
		);
	});

	const totalMastered = $derived(rows.reduce((sum, row) => sum + row.mastered_vocab, 0));
	const totalActiveVocab = $derived(rows.reduce((sum, row) => sum + row.total_vocab, 0));

	function getPercent(part: number, total: number): number {
		if (total <= 0) return 0;
		return Math.min(100, Math.max(0, (part / total) * 100));
	}
</script>

<Card.Root>
	<Card.Header>
		<div class="flex flex-wrap items-start justify-between gap-3">
			<div class="flex items-start gap-3">
				<span
					class="inline-flex size-10 shrink-0 items-center justify-center rounded-xl bg-secondary text-primary"
				>
					<GraduationCap class="size-5" aria-hidden="true" />
				</span>
				<div class="flex flex-col gap-0.5">
					<Card.Title class="text-base font-bold sm:text-lg">Penguasaan Kosakata JLPT</Card.Title>
					<Card.Description class="text-xs">
						Kosakata dianggap dikuasai saat mencapai tahap Review dengan stabilitas ingatan minimal
						21 hari.
					</Card.Description>
				</div>
			</div>
			<Badge variant="secondary" class="h-auto px-3 py-1 text-xs font-semibold tabular-nums">
				{totalMastered} / {totalActiveVocab} dikuasai
			</Badge>
		</div>
	</Card.Header>

	<Card.Content class="flex flex-col gap-3">
		{#each rows as row (row.level_code)}
			{@const masteredPct = getPercent(row.mastered_vocab, row.total_vocab)}
			{@const learningPct = Math.min(
				100 - masteredPct,
				getPercent(row.learning_vocab, row.total_vocab)
			)}
			{@const roundedMastery = Math.round(masteredPct)}
			{@const hasProgress = row.total_vocab > 0 || row.learning_vocab > 0 || row.mastered_vocab > 0}
			<div
				class={cn(
					'flex flex-col gap-2 transition-colors',
					hasProgress
						? 'rounded-2xl border border-amber-200/70 bg-amber-50/60 p-3.5 dark:border-amber-900/50 dark:bg-amber-950/25'
						: 'px-3.5 py-2'
				)}
			>
				<div class="flex items-center justify-between gap-2 text-xs">
					<div class="flex flex-wrap items-center gap-2.5">
						<Badge
							variant={hasProgress ? 'outline' : 'secondary'}
							class={cn(
								'min-w-10 justify-center px-2.5 py-0.5 font-semibold',
								hasProgress &&
									'border-amber-300 bg-amber-100/90 text-amber-900 dark:border-amber-800 dark:bg-amber-950/60 dark:text-amber-200'
							)}
						>
							{row.level_code}
						</Badge>
						<span
							class={cn(
								'tabular-nums',
								hasProgress ? 'text-foreground' : 'text-muted-foreground'
							)}
						>
							<strong class="font-semibold text-foreground">{row.mastered_vocab}</strong> dikuasai ·
							{row.learning_vocab} dipelajari · {row.total_vocab} total
						</span>
					</div>
					<span
						class={cn(
							'font-mono text-sm font-bold tabular-nums',
							hasProgress ? 'text-amber-800 dark:text-amber-300' : 'text-muted-foreground'
						)}
					>
						{roundedMastery}%
					</span>
				</div>

				<div
					class={cn(
						'flex w-full overflow-hidden rounded-full',
						hasProgress ? 'h-2.5 bg-background/90' : 'h-2 bg-muted'
					)}
					role="progressbar"
					aria-label={`Penguasaan JLPT ${row.level_code}: ${roundedMastery}%`}
					aria-valuenow={roundedMastery}
					aria-valuemin={0}
					aria-valuemax={100}
				>
					{#if masteredPct > 0}
						<div
							class="h-full bg-emerald-600 transition-[width] duration-500 dark:bg-emerald-500"
							style:width={`${masteredPct}%`}
						></div>
					{/if}
					{#if learningPct > 0}
						<div
							class="h-full bg-amber-500 transition-[width] duration-500 dark:bg-amber-400"
							style:width={`${learningPct}%`}
						></div>
					{/if}
				</div>
			</div>
		{/each}
	</Card.Content>

	<Card.Footer class="flex-col items-stretch gap-3">
		<Separator />
		<div class="flex flex-wrap items-center gap-5 text-xs text-muted-foreground">
			<span class="inline-flex items-center gap-2">
				<span class="size-2.5 rounded-full bg-emerald-600 dark:bg-emerald-500" aria-hidden="true"></span>
				Dikuasai
			</span>
			<span class="inline-flex items-center gap-2">
				<span class="size-2.5 rounded-full bg-amber-500 dark:bg-amber-400" aria-hidden="true"></span>
				Sedang dipelajari
			</span>
			<span class="inline-flex items-center gap-2">
				<span class="size-2.5 rounded-full bg-muted" aria-hidden="true"></span>
				Belum dipelajari
			</span>
		</div>
	</Card.Footer>
</Card.Root>
