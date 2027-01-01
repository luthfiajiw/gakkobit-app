<script lang="ts">
	import type { PricingDetail } from '../../domain/entities/landing-pricing.entity';
	import scenery from '$lib/assets/images/landing-fuji.svg';
	import blossom from '$lib/assets/images/landing-sakura.svg';
	import TrainFront from '@lucide/svelte/icons/train-front';

	let { detail }: { detail: PricingDetail } = $props();
</script>

<div class="relative flex min-w-0 flex-col justify-between overflow-hidden bg-(--landing-sky)">
	<img src={blossom} alt="" class="pointer-events-none absolute top-0 right-0 w-[24%]" />
	<div class="landing-hero-content relative px-6 pt-6 pb-2 sm:px-10 sm:pt-9 lg:px-12">
		<p class="flex items-center gap-2 pr-[16%] text-sm font-bold text-primary">
			<TrainFront class="size-5 shrink-0" aria-hidden="true" />
			Paket {detail.code}{detail.tag ? ` · ${detail.tag}` : ''}
		</p>
		<h1
			class="mt-3 text-4xl leading-tight font-extrabold tracking-[-0.045em] text-balance sm:text-5xl lg:text-6xl"
		>
			{detail.name}
		</h1>
		{#if detail.description}
			<p
				class="mt-3 max-w-xl text-sm leading-relaxed font-medium text-pretty text-muted-foreground sm:text-base"
			>
				{detail.description}
			</p>
		{/if}
	</div>
	<img
		src={scenery}
		alt=""
		width="1600"
		height="460"
		class="min-h-26 w-full object-cover object-bottom md:min-h-40"
	/>
</div>
