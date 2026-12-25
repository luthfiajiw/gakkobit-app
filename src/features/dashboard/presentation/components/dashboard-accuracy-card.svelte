<script lang="ts">
	import { Badge } from '$lib/components/ui/badge/index.js';
	import * as Card from '$lib/components/ui/card/index.js';
	import { Separator } from '$lib/components/ui/separator/index.js';
	import type { SrsAccuracy30d } from '$features/srs/domain/entities/srs.entity';
	import { cn } from '$lib/utils.js';
	import { CircleCheck as CheckCircle2, TrendingUp } from '@lucide/svelte';

	interface Props {
		accuracy: SrsAccuracy30d | null;
	}

	let { accuracy }: Props = $props();

	const totalReviews = $derived(accuracy?.total_reviews ?? 0);
	const correctReviews = $derived(accuracy?.correct_reviews ?? 0);
	const accuracyPercent = $derived(accuracy?.accuracy_percent ?? 0);
	const clampedPercent = $derived(Math.min(100, Math.max(0, accuracyPercent)));
	const formattedPercent = $derived(
		Number.isInteger(accuracyPercent) ? `${accuracyPercent}%` : `${accuracyPercent.toFixed(1)}%`
	);

	const tier = $derived.by(() => {
		if (totalReviews === 0) return null;
		if (accuracyPercent >= 85) {
			return {
				label: 'Sangat Baik',
				badgeClass:
					'border-emerald-300 bg-emerald-100/80 text-emerald-900 dark:border-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-200',
				valueClass: 'text-emerald-700 dark:text-emerald-400',
				trackClass: 'bg-emerald-100/80 dark:bg-emerald-950/50',
				barClass: 'bg-emerald-600 dark:bg-emerald-500'
			};
		}
		if (accuracyPercent >= 70) {
			return {
				label: 'Baik',
				badgeClass:
					'border-sky-300 bg-sky-100/80 text-sky-900 dark:border-sky-800 dark:bg-sky-950/60 dark:text-sky-200',
				valueClass: 'text-sky-700 dark:text-sky-400',
				trackClass: 'bg-sky-100/80 dark:bg-sky-950/50',
				barClass: 'bg-sky-600 dark:bg-sky-500'
			};
		}
		return {
			label: 'Perlu Latihan',
			badgeClass:
				'border-amber-300 bg-amber-100/80 text-amber-900 dark:border-amber-800 dark:bg-amber-950/60 dark:text-amber-200',
			valueClass: 'text-amber-700 dark:text-amber-400',
			trackClass: 'bg-amber-100/80 dark:bg-amber-950/50',
			barClass: 'bg-amber-500 dark:bg-amber-400'
		};
	});
</script>

<Card.Root>
	<Card.Header>
		<div class="flex items-start justify-between gap-2">
			<div class="flex flex-col gap-0.5">
				<Card.Title class="text-base font-bold sm:text-lg">Akurasi Review 30 Hari</Card.Title>
				<Card.Description class="text-xs">Sulit, Bagus, atau Mudah</Card.Description>
			</div>
			{#if tier}
				<Badge
					variant="outline"
					class={cn('h-auto shrink-0 px-2.5 py-1 text-[11px] font-semibold', tier.badgeClass)}
				>
					{tier.label}
				</Badge>
			{/if}
		</div>
	</Card.Header>

	<Card.Content class="flex flex-col gap-5">
		{#if totalReviews === 0}
			<div
				class="flex flex-col items-center justify-center gap-1 rounded-2xl border border-dashed px-4 py-8 text-center"
			>
				<TrendingUp class="mb-1.5 size-8 text-muted-foreground/60" aria-hidden="true" />
				<p class="text-sm font-semibold text-foreground">Belum ada riwayat review</p>
				<p class="max-w-xs text-xs leading-relaxed text-muted-foreground">
					Selesaikan sesi review SRS pertama Anda untuk mulai melihat tren akurasi 30 hari terakhir.
				</p>
			</div>
		{:else}
			<div class="flex flex-col gap-2">
				<div class="flex items-baseline gap-2">
					<span
						class={cn(
							'font-mono text-3xl font-bold tabular-nums',
							tier?.valueClass ?? 'text-foreground'
						)}
					>
						{formattedPercent}
					</span>
					<span class="text-xs font-medium text-muted-foreground">jawaban benar</span>
				</div>

				<div
					class={cn('h-2.5 w-full overflow-hidden rounded-full', tier?.trackClass ?? 'bg-muted')}
					role="progressbar"
					aria-label={`Akurasi review 30 hari ${formattedPercent}`}
					aria-valuenow={Math.round(clampedPercent)}
					aria-valuemin={0}
					aria-valuemax={100}
				>
					<div
						class={cn('h-full rounded-full transition-[width] duration-500', tier?.barClass ?? 'bg-primary')}
						style:width={`${clampedPercent}%`}
					></div>
				</div>
			</div>

			<div class="grid grid-cols-2 gap-3">
				<div class="flex flex-col gap-1 rounded-2xl border border-border/50 bg-muted/60 p-3.5">
					<span class="text-xs text-muted-foreground">Jawaban Benar</span>
					<div class="flex items-center gap-1.5">
						<CheckCircle2 class="size-4 text-emerald-600 dark:text-emerald-400" aria-hidden="true" />
						<span class="font-mono text-base font-bold text-foreground tabular-nums">
							{correctReviews}
						</span>
					</div>
				</div>
				<div class="flex flex-col gap-1 rounded-2xl border border-border/50 bg-muted/60 p-3.5">
					<span class="text-xs text-muted-foreground">Total Review</span>
					<span class="font-mono text-base font-bold text-foreground tabular-nums">
						{totalReviews}
					</span>
				</div>
			</div>
		{/if}
	</Card.Content>

	{#if totalReviews > 0}
		<Card.Footer class="flex-col items-stretch gap-3">
			<Separator />
			<p class="text-xs text-muted-foreground tabular-nums">
				Target ideal FSRS berada di kisaran <strong class="font-semibold text-foreground"
					>85%–90%</strong
				>.
			</p>
		</Card.Footer>
	{/if}
</Card.Root>
