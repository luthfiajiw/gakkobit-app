<script lang="ts">
	import { resolve } from '$app/paths';
	import { goto } from '$app/navigation';
	import ArrowLeft from '@lucide/svelte/icons/arrow-left';
	import LandingFrame from '../components/landing-frame.svelte';
	import LandingPricingPaymentMethodList from '../components/landing-pricing-payment-method-list.svelte';
	import LandingPricingPaymentSummary from '../components/landing-pricing-payment-summary.svelte';
	import LandingPricingPaymentSuccess from '../components/landing-pricing-payment-success.svelte';
	import { PAYMENT_METHODS, VA_BANKS } from '../components/landing-pricing-payment.config';
	import type { PricingDetail, PricingPlan } from '../../domain/entities/landing-pricing.entity';
	import type { PaymentMethodId } from '../../domain/entities/landing-pricing-payment.entity';
	import { getPricingPaymentSummaryUseCase } from '$dependencies/landing-page.dependency';
	import type { AuthUser } from '$features/auth/domain/entities/auth.entity';
	import { getLandingPricingPaymentContext } from '../contexts/landing-pricing-payment-context.svelte';

	interface Props {
		data: {
			user?: AuthUser | null;
			code: string;
			detail?: PricingDetail;
			pricingPlans?: PricingPlan[];
		};
	}

	let { data }: Props = $props();
	const payment = getLandingPricingPaymentContext();
	const detail = $derived(data.detail ?? payment.selectedPackage);
	const summary = $derived(detail ? getPricingPaymentSummaryUseCase.exec(detail.price) : null);
	let selectedMethod = $state<PaymentMethodId>(PAYMENT_METHODS[0].id);
	let selectedBank = $state(VA_BANKS[0]);
	const method = $derived(
		selectedMethod === 'va'
			? `Virtual Account ${selectedBank}`
			: PAYMENT_METHODS.find((item) => item.id === selectedMethod)!.title
	);
	let completed = $state(false);

	$effect(() => {
		if (!detail) goto(resolve('/pricing/[code]', { code: data.code.toLowerCase() }));
	});
</script>

<svelte:head>
	<title>
		{completed ? 'Simulasi selesai' : 'Simulasi pembayaran'}
		{detail?.name ?? ''} - Gakkobit
	</title>
	<meta
		name="description"
		content="Coba pilih metode pembayaran dan lihat ringkasan paket belajar Gakkobit tanpa transaksi nyata."
	/>
</svelte:head>

<LandingFrame user={data.user} plans={data.pricingPlans}>
	<main
		class="mx-auto min-h-[85vh] max-w-7xl px-5 pt-24 pb-14 wrap-anywhere sm:px-10 sm:pt-30 sm:pb-20"
	>
		{#if !detail || !summary}
			<p role="status" class="py-24 text-center">Memuat ringkasan paket…</p>
		{:else if completed}
			<LandingPricingPaymentSuccess {detail} {method} total={summary.total} />
		{:else}
			<a
				href={resolve('/pricing/[code]', { code: data.code.toLowerCase() })}
				class="inline-flex items-center gap-2 py-1 text-sm font-bold text-primary hover:underline"
			>
				<ArrowLeft class="size-4" aria-hidden="true" /> Kembali ke {detail.name}
			</a>
			<h1 class="mt-5 text-4xl font-extrabold tracking-tight sm:text-5xl">
				Simulasi <span class="text-primary">pembayaran</span>
			</h1>
			<p class="mt-3 max-w-xl leading-relaxed text-muted-foreground">
				Coba alur pembayaran tanpa memasukkan data pribadi. Simulasi ini tidak menagih biaya atau
				mengaktifkan paket.
			</p>
			<div
				class="mt-9 grid items-start gap-9 lg:grid-cols-[minmax(0,1.4fr)_minmax(0,1fr)] lg:gap-14"
			>
				<LandingPricingPaymentMethodList bind:selectedMethod bind:selectedBank />
				<LandingPricingPaymentSummary
					{detail}
					{summary}
					{method}
					onConfirm={() => (completed = true)}
				/>
			</div>
		{/if}
	</main>
</LandingFrame>
