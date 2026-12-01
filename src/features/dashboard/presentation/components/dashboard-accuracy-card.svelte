<script lang="ts">
	import { Badge } from '$lib/components/ui/badge/index.js';
	import * as Card from '$lib/components/ui/card/index.js';
	import type { SrsAccuracy30d } from '$features/srs/domain/entities/srs.entity';
	import { CheckCircle2, Target, TrendingUp } from 'lucide-svelte';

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
					'border-emerald-300 bg-emerald-50 text-emerald-700 dark:border-emerald-800 dark:bg-emerald-950/40 dark:text-emerald-300',
				barClass: 'bg-emerald-500'
			};
		}
		if (accuracyPercent >= 70) {
			return {
				label: 'Baik',
				badgeClass:
					'border-sky-300 bg-sky-50 text-sky-700 dark:border-sky-800 dark:bg-sky-950/40 dark:text-sky-300',
				barClass: 'bg-sky-500'
			};
		}
		return {
			label: 'Perlu Latihan',
			badgeClass:
				'border-amber-300 bg-amber-50 text-amber-800 dark:border-amber-800 dark:bg-amber-950/40 dark:text-amber-300',
			barClass: 'bg-amber-500'
		};
	});
</script>

<Card.Root class="flex h-full flex-col justify-between shadow-xs">
	<Card.Header class="pb-3">
		<div class="flex items-center justify-between gap-2">
			<div class="flex items-center gap-2">
				<Target class="size-5 text-primary" />
				<Card.Title class="text-base font-bold">Akurasi Review 30 Hari</Card.Title>
			</div>
			{#if tier}
				<Badge variant="outline" class={`text-[11px] font-semibold ${tier.badgeClass}`}>
					{tier.label}
				</Badge>
			{/if}
		</div>
		<Card.Description class="text-xs">
			Persentase jawaban benar (Sulit, Bagus, atau Mudah) dalam 30 hari terakhir.
		</Card.Description>
	</Card.Header>

	<Card.Content class="flex flex-1 flex-col justify-between gap-5">
		{#if totalReviews === 0}
			<div class="flex flex-1 flex-col items-center justify-center rounded-xl border border-dashed px-4 py-8 text-center">
				<TrendingUp class="mb-2.5 size-8 text-muted-foreground/60" />
				<p class="text-sm font-semibold text-foreground">Belum ada riwayat review</p>
				<p class="mt-1 max-w-xs text-xs leading-relaxed text-muted-foreground">
					Selesaikan sesi review SRS pertama Anda untuk mulai melihat tren akurasi 30 hari terakhir.
				</p>
			</div>
		{:else}
			<div class="flex flex-col gap-4">
				<div class="flex items-baseline gap-2">
					<span class="text-4xl font-extrabold tracking-tight text-foreground">
						{formattedPercent}
					</span>
					<span class="text-xs font-medium text-muted-foreground">jawaban benar</span>
				</div>

				<div
					class="h-3 w-full overflow-hidden rounded-full bg-muted"
					role="progressbar"
					aria-label={`Akurasi review 30 hari ${formattedPercent}`}
					aria-valuenow={Math.round(clampedPercent)}
					aria-valuemin={0}
					aria-valuemax={100}
				>
					<div
						class={`h-full rounded-full transition-[width] duration-500 ${tier?.barClass ?? 'bg-primary'}`}
						style:width={`${clampedPercent}%`}
					></div>
				</div>

				<div class="grid grid-cols-2 gap-3 pt-1">
					<div class="rounded-xl border bg-muted/40 px-3.5 py-2.5">
						<p class="text-xs text-muted-foreground">Jawaban Benar</p>
						<p class="mt-0.5 inline-flex items-center gap-1.5 text-xl font-bold text-foreground">
							<CheckCircle2 class="size-4 text-emerald-500" />
							{correctReviews}
						</p>
					</div>
					<div class="rounded-xl border bg-muted/40 px-3.5 py-2.5">
						<p class="text-xs text-muted-foreground">Total Review</p>
						<p class="mt-0.5 text-xl font-bold text-foreground">{totalReviews}</p>
					</div>
				</div>
			</div>

			<p class="border-t pt-3 text-xs text-muted-foreground">
				Target ideal FSRS berada di kisaran <strong class="font-semibold text-foreground">85%–90%</strong>.
			</p>
		{/if}
	</Card.Content>
</Card.Root>
