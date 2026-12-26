<script lang="ts">
	import ArrowRight from '@lucide/svelte/icons/arrow-right';
	import Check from '@lucide/svelte/icons/check';
	import { resolve } from '$app/paths';
	import type { PricingPlan } from '$features/landing-page/domain/entities/landing-pricing.entity';
	import { formatRupiah } from '../utils/landing-pricing-format';

	let { plans }: { plans: PricingPlan[] | undefined } = $props();
</script>

{#if !plans}
	<section
		id="harga"
		class="grid min-h-96 scroll-mt-20 place-items-center bg-foreground text-background"
		aria-busy="true"
	>
		<p role="status">Memuat paket belajar…</p>
	</section>
{:else if plans.length}
	<section id="harga" class="scroll-mt-20 bg-foreground px-5 py-16 text-background sm:py-20">
		<h2 class="mb-10 text-center text-3xl font-extrabold tracking-tight sm:text-5xl">
			Pilih paket belajarmu
		</h2>
		<div class="mx-auto flex max-w-7xl flex-wrap justify-center gap-4">
			{#each plans as plan (plan.id)}
				<article
					class="flex max-w-sm min-w-0 flex-1 basis-56 flex-col rounded-3xl bg-background p-5 wrap-anywhere text-foreground"
				>
					<div
						class="mb-4 flex flex-wrap items-center justify-between gap-2 text-sm font-bold text-primary"
					>
						{plan.code}
						{#if plan.tag}<span class="text-xs text-muted-foreground">{plan.tag}</span>{/if}
					</div>
					<h3 class="text-xl font-bold">{plan.name}</h3>
					{#if plan.description}<p class="mt-2 text-sm text-muted-foreground">
							{plan.description}
						</p>{/if}
					<p class="mt-5 text-2xl font-extrabold">{formatRupiah(plan.price)}</p>
					<p class="mb-5 text-sm text-muted-foreground">
						{plan.price === 0 ? 'Akses gratis selamanya' : 'Sekali bayar, akses selamanya'}
					</p>
					<ul class="mb-6 flex flex-col gap-2 text-sm">
						{#each plan.points as point (point)}
							<li class="flex gap-2">
								<Check class="mt-0.5 size-4 shrink-0 text-primary" aria-hidden="true" />{point}
							</li>
						{/each}
					</ul>
					<a
						class="mt-auto inline-flex items-center justify-center gap-2 rounded-full border-2 border-primary px-3 py-2.5 text-sm font-bold text-primary hover:bg-primary hover:text-primary-foreground"
						href={resolve('/pricing/[code]', { code: plan.code.toLowerCase() })}
					>
						Lihat detail {plan.code}
						<ArrowRight class="size-4" aria-hidden="true" />
					</a>
				</article>
			{/each}
		</div>
	</section>
{/if}

<style>
	/* A single ticket has room for the inclusions alongside the price. */
	@media (min-width: 48rem) {
		article:only-child {
			display: grid;
			max-width: 52rem;
			grid-template-columns: 1fr 1fr;
			column-gap: 2rem;
			padding: 2rem;
		}

		article:only-child > :is(div, h3, p) {
			grid-column: 1;
		}

		article:only-child > p:last-of-type {
			margin-bottom: 0;
		}

		article:only-child ul {
			grid-column: 2;
			grid-row: 1 / 5;
			border-left: 2px dashed var(--landing-gold);
			padding-left: 2rem;
			justify-content: center;
		}

		article:only-child a {
			grid-column: 2;
			grid-row: 5;
			margin-left: 2rem;
		}
	}
</style>
