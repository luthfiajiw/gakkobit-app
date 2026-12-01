<script lang="ts">
	import { Badge } from '$lib/components/ui/badge/index.js';
	import * as Card from '$lib/components/ui/card/index.js';
	import type {
		SrsJlptMasteryLevel,
		SrsStats
	} from '$features/srs/domain/entities/srs.entity';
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

<Card.Root class="flex h-full flex-col justify-between shadow-xs">
	<Card.Header class="pb-4">
		<div class="flex flex-wrap items-center justify-between gap-2">
			<div class="flex items-center gap-2">
				<GraduationCap class="size-5 text-primary" />
				<Card.Title class="text-base font-bold">Penguasaan Kosakata JLPT</Card.Title>
			</div>
			<Badge variant="secondary" class="text-xs font-semibold">
				{totalMastered} / {totalActiveVocab} dikuasai
			</Badge>
		</div>
		<Card.Description class="text-xs">
			Kosakata dianggap dikuasai saat mencapai tahap Review dengan stabilitas ingatan minimal 21
			hari.
		</Card.Description>
	</Card.Header>

	<Card.Content class="flex flex-1 flex-col justify-between gap-4">
		<div class="flex flex-col gap-3.5">
			{#each rows as row (row.level_code)}
				{@const masteredPct = getPercent(row.mastered_vocab, row.total_vocab)}
				{@const learningPct = Math.min(
					100 - masteredPct,
					getPercent(row.learning_vocab, row.total_vocab)
				)}
				{@const roundedMastery = Math.round(masteredPct)}
				<div class="space-y-1.5">
					<div class="flex items-center justify-between gap-2 text-xs">
						<div class="flex items-center gap-2">
							<Badge variant="outline" class="min-w-10 justify-center px-2 py-0.5 font-bold">
								{row.level_code}
							</Badge>
							<span class="text-muted-foreground">
								<strong class="font-semibold text-foreground">{row.mastered_vocab}</strong> dikuasai
								· {row.learning_vocab} dipelajari · {row.total_vocab} total
							</span>
						</div>
						<span class="font-bold text-foreground">{roundedMastery}%</span>
					</div>

					<div
						class="flex h-2.5 w-full overflow-hidden rounded-full bg-muted"
						role="progressbar"
						aria-label={`Penguasaan JLPT ${row.level_code}: ${roundedMastery}%`}
						aria-valuenow={roundedMastery}
						aria-valuemin={0}
						aria-valuemax={100}
					>
						{#if masteredPct > 0}
							<div
								class="h-full bg-emerald-500 transition-[width] duration-500"
								style:width={`${masteredPct}%`}
							></div>
						{/if}
						{#if learningPct > 0}
							<div
								class="h-full bg-amber-400 transition-[width] duration-500 dark:bg-amber-500"
								style:width={`${learningPct}%`}
							></div>
						{/if}
					</div>
				</div>
			{/each}
		</div>

		<div class="flex flex-wrap items-center gap-4 border-t pt-3 text-xs text-muted-foreground">
			<span class="inline-flex items-center gap-1.5">
				<span class="size-2.5 rounded-full bg-emerald-500" aria-hidden="true"></span>
				Dikuasai
			</span>
			<span class="inline-flex items-center gap-1.5">
				<span class="size-2.5 rounded-full bg-amber-400 dark:bg-amber-500" aria-hidden="true"></span>
				Sedang dipelajari
			</span>
			<span class="inline-flex items-center gap-1.5">
				<span class="size-2.5 rounded-full bg-muted" aria-hidden="true"></span>
				Belum dipelajari
			</span>
		</div>
	</Card.Content>
</Card.Root>
