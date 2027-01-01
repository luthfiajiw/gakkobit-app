<script lang="ts">
	import { resolve } from '$app/paths';
	import type { ResolvedPathname } from '$app/types';
	import ArrowLeft from '@lucide/svelte/icons/arrow-left';
	import LandingFrame from '../components/landing-frame.svelte';
	import LandingPricingDetailHeroSection from '../components/landing-pricing-detail-hero-section.svelte';
	import LandingPricingDetailCurriculumSection from '../components/landing-pricing-detail-curriculum-section.svelte';
	import LandingPricingDetailPrerequisitesSection from '../components/landing-pricing-detail-prerequisites-section.svelte';
	import LandingPricingDetailFaqSection from '../components/landing-pricing-detail-faq-section.svelte';
	import LandingPricingDetailSidebar from '../components/landing-pricing-detail-sidebar.svelte';
	import type { PricingDetail, PricingPlan } from '../../domain/entities/landing-pricing.entity';
	import type { AuthUser } from '$features/auth/domain/entities/auth.entity';

	interface Props {
		data: {
			user?: AuthUser | null;
			detail: PricingDetail;
			pricingPlans?: PricingPlan[];
		};
	}

	let { data }: Props = $props();
	const detail = $derived(data.detail);
</script>

<svelte:head>
	<title>{detail.name} - Gakkobit</title>
	{#if detail.description}
		<meta name="description" content={detail.description} />
	{/if}
</svelte:head>

<LandingFrame user={data.user} plans={data.pricingPlans}>
	<main class="pt-17 wrap-anywhere sm:pt-20">
		<div class="mx-auto max-w-7xl px-5 pt-5 sm:px-10 sm:pt-7">
			<a
				href={`${resolve('/')}#harga` as ResolvedPathname}
				class="landing-enter mb-5 inline-flex items-center gap-2 py-1 text-sm font-bold text-primary hover:underline"
			>
				<ArrowLeft class="size-4" aria-hidden="true" /> Semua paket
			</a>
			<section class="landing-ticket md:grid-cols-[minmax(0,1.8fr)_minmax(19rem,1fr)]">
				{#key detail.id}
					<LandingPricingDetailHeroSection {detail} />
					<LandingPricingDetailSidebar {detail} user={data.user} />
				{/key}
			</section>
		</div>
		<div
			class="mx-auto grid max-w-7xl items-start gap-12 px-5 py-12 sm:px-10 sm:py-16 lg:grid-cols-[minmax(0,1.7fr)_minmax(0,1fr)] lg:gap-16"
		>
			{#key detail.id}
				<LandingPricingDetailCurriculumSection {detail} />
				<LandingPricingDetailPrerequisitesSection points={detail.points} />
			{/key}
		</div>
		<LandingPricingDetailFaqSection free={detail.price === 0} />
	</main>
</LandingFrame>
