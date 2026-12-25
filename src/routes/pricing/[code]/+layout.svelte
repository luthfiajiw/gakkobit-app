<script lang="ts">
	import { page } from '$app/state';
	import {
		createLandingPricingPaymentState,
		setLandingPricingPaymentContext
	} from '$features/landing-page/presentation/contexts/landing-pricing-payment-context.svelte';
	import type { LayoutProps } from './$types';

	let { children }: LayoutProps = $props();

	setLandingPricingPaymentContext(createLandingPricingPaymentState(() => page.params.code));
</script>

{@render children?.()}
