<script lang="ts">
	import { resolve } from '$app/paths';
	import type { ResolvedPathname } from '$app/types';
	import logoFull from '$lib/assets/images/gakkobit-wordmark.webp';
	import type { PricingPlan } from '$features/landing-page/domain/entities/landing-pricing.entity';

	let { plans = [] }: { plans?: PricingPlan[] } = $props();
</script>

<footer class="border-t border-foreground/10 bg-background px-6 py-10 text-sm text-foreground">
	<div class="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-6">
		<a href={resolve('/')}><img alt="Gakkobit" class="w-32" src={logoFull} /></a>
		<nav aria-label="Tautan halaman" class="flex flex-wrap gap-x-6 gap-y-3 font-semibold">
			<a href={`${resolve('/')}#cara-belajar` as ResolvedPathname} class="hover:underline">
				Cara belajar
			</a>
			{#each plans as plan (plan.id)}
				<a
					href={resolve('/pricing/[code]', { code: plan.code.toLowerCase() })}
					class="hover:underline"
				>
					{plan.name}{plan.tag ? ` (${plan.tag})` : ''}
				</a>
			{/each}
		</nav>
		<p class="text-muted-foreground">© {new Date().getFullYear()} Gakkobit</p>
	</div>
</footer>
