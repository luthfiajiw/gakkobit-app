<script lang="ts">
	import { resolve } from '$app/paths';
	import ArrowRight from '@lucide/svelte/icons/arrow-right';
	import { onMount } from 'svelte';
	import { getPricingPlansUseCase } from '$dependencies/landing-page.dependency';
	import { getPublicLevelsUseCase } from '$dependencies/course.dependency';
	import LandingFrame from '../components/landing-frame.svelte';
	import LandingHeroSection from '../components/landing-hero-section.svelte';
	import LandingJourneySection from '../components/landing-journey-section.svelte';
	import LandingPricingSection from '../components/landing-pricing-section.svelte';
	import LandingCtaSection from '../components/landing-cta-section.svelte';
	import type { AuthUser } from '$features/auth/domain/entities/auth.entity';
	import type { PricingPlan } from '$features/landing-page/domain/entities/landing-pricing.entity';

	interface Props {
		data: {
			user?: AuthUser | null;
		};
	}

	let { data }: Props = $props();
	let activePlans = $state.raw<PricingPlan[]>();

	onMount(async () => {
		const plans = await getPricingPlansUseCase.exec().catch(() => []);
		if (plans.length) {
			activePlans = plans;
			return;
		}
		const levels = await getPublicLevelsUseCase.exec().catch(() => []);
		activePlans = levels.map((level) => ({ ...level, points: level.points ?? [] }));
	});
</script>

{#snippet startLearning()}
	<a
		href={data.user ? resolve('/dashboard') : resolve('/register')}
		class="inline-flex min-h-13 items-center justify-center gap-3 rounded-full bg-primary px-7 font-bold text-primary-foreground shadow-[0_4px_0_var(--landing-shadow)] transition-colors hover:bg-primary-hover motion-safe:active:translate-y-0.5"
	>
		{data.user ? 'Lanjut belajar' : 'Mulai belajar'}
		<ArrowRight class="size-5" aria-hidden="true" />
	</a>
{/snippet}

<LandingFrame user={data.user} plans={activePlans} hasPlans={activePlans?.length !== 0}>
	<main>
		<LandingHeroSection {startLearning} />
		<LandingJourneySection />
		<LandingPricingSection plans={activePlans} />
		<LandingCtaSection {startLearning} />
	</main>
</LandingFrame>
