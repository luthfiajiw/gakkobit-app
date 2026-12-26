<script lang="ts">
	import ArrowRight from '@lucide/svelte/icons/arrow-right';
	import Ticket from '@lucide/svelte/icons/ticket';
	import type { PricingDetail } from '../../domain/entities/landing-pricing.entity';
	import type { PricingPaymentSummary } from '../../domain/entities/landing-pricing-payment.entity';
	import { formatRupiah } from '../utils/landing-pricing-format';
	import LandingPricingPaymentTrustBadges from './landing-pricing-payment-trust-badges.svelte';

	interface Props {
		detail: PricingDetail;
		summary: PricingPaymentSummary;
		method: string;
		onConfirm: () => void;
	}

	let { detail, summary, method, onConfirm }: Props = $props();
</script>

<aside
	class="overflow-hidden rounded-3xl border border-foreground/15 bg-primary-foreground lg:sticky lg:top-24"
>
	<div class="flex items-center gap-3 bg-foreground px-6 py-5 text-background sm:px-8">
		<Ticket class="size-6 text-(--landing-gold)" aria-hidden="true" />
		<h2 class="text-xl font-extrabold tracking-tight">Ringkasan pesanan</h2>
	</div>
	<div class="p-6 sm:p-8">
		<h3 class="text-2xl font-extrabold tracking-tight">{detail.name}</h3>
		<p class="mt-1 text-sm text-muted-foreground">
			{detail.total_modules} modul · {detail.total_lessons} pelajaran
		</p>
		<dl class="mt-6 flex flex-col gap-3 text-sm">
			<div class="flex justify-between gap-4">
				<dt class="shrink-0 text-muted-foreground">Metode</dt>
				<dd class="text-right font-bold" aria-live="polite">{method}</dd>
			</div>
			<div class="flex justify-between gap-4">
				<dt class="text-muted-foreground">Harga paket</dt>
				<dd class="font-semibold">{formatRupiah(summary.subtotal)}</dd>
			</div>
			{#if summary.serviceFee > 0}
				<div class="flex justify-between gap-4">
					<dt class="text-muted-foreground">Biaya layanan</dt>
					<dd>{formatRupiah(summary.serviceFee)}</dd>
				</div>
			{/if}
			<div
				class="mt-2 flex flex-wrap items-center justify-between gap-2 border-t-2 border-dashed border-(--landing-gold) pt-5"
			>
				<dt class="font-bold">Total termasuk PPN</dt>
				<dd class="text-2xl font-extrabold tracking-tight text-primary">
					{formatRupiah(summary.total)}
				</dd>
			</div>
		</dl>
		<button
			type="button"
			onclick={onConfirm}
			class="mt-6 inline-flex min-h-13 w-full items-center justify-center gap-2 rounded-full bg-primary px-4 py-3 font-bold text-primary-foreground shadow-[0_4px_0_var(--landing-shadow)] transition-colors hover:bg-primary-hover motion-safe:active:translate-y-0.5"
		>
			Selesaikan simulasi <ArrowRight class="size-5" aria-hidden="true" />
		</button>
		<p class="mt-4 text-center text-sm text-muted-foreground">Tidak ada uang yang ditagih.</p>
		<LandingPricingPaymentTrustBadges />
	</div>
</aside>
