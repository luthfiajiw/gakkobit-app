<script lang="ts">
	import type { Snippet } from 'svelte';
	import type { AuthUser } from '$features/auth/domain/entities/auth.entity';
	import type { PricingPlan } from '../../domain/entities/landing-pricing.entity';
	import LandingHeader from './landing-header.svelte';
	import LandingFooterSection from './landing-footer-section.svelte';

	interface Props {
		user?: AuthUser | null;
		plans?: PricingPlan[];
		hasPlans?: boolean;
		children: Snippet;
	}

	let { user, plans, hasPlans = true, children }: Props = $props();
</script>

<div class="landing min-h-screen bg-background text-foreground antialiased">
	<LandingHeader {user} {hasPlans} />
	{@render children()}
	<LandingFooterSection {plans} />
</div>
