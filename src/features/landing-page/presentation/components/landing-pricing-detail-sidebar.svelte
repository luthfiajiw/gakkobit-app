<script lang="ts">
	import { resolve } from '$app/paths';
	import ArrowRight from '@lucide/svelte/icons/arrow-right';
	import CirclePlay from '@lucide/svelte/icons/circle-play';
	import Ticket from '@lucide/svelte/icons/ticket';
	import type { PricingDetail } from '../../domain/entities/landing-pricing.entity';
	import type { AuthUser } from '$features/auth/domain/entities/auth.entity';
	import { getLandingPricingPaymentContext } from '../contexts/landing-pricing-payment-context.svelte';
	import { formatRupiah } from '../utils/landing-pricing-format';

	let { detail, user }: { detail: PricingDetail; user?: AuthUser | null } = $props();
	const payment = getLandingPricingPaymentContext();
	const free = $derived(detail.price === 0);
	const learningPath = $derived(resolve(user ? '/courses' : '/register'));
</script>

<aside
	class="landing-ticket-stub landing-hero-content flex min-w-0 flex-col justify-center gap-5 px-6 py-7 sm:p-9 lg:p-10"
>
	<div>
		<p class="flex items-center gap-2 text-sm font-bold text-primary">
			<Ticket class="size-5" aria-hidden="true" /> Tiket belajar
		</p>
		<p class="mt-3 text-4xl font-extrabold tracking-tight lg:text-[2.75rem]">
			{formatRupiah(detail.price)}
		</p>
		<p class="mt-1 text-sm font-medium text-muted-foreground">
			{free ? 'Akses gratis selamanya' : 'Sekali bayar, akses selamanya'}
		</p>
	</div>
	<a
		href={free
			? learningPath
			: resolve('/pricing/[code]/payment', { code: detail.code.toLowerCase() })}
		onclick={() => {
			if (!free) payment.setPackage(detail);
		}}
		class="inline-flex min-h-13 items-center justify-center gap-2 rounded-full bg-primary px-4 py-3 text-center font-bold text-primary-foreground shadow-[0_4px_0_var(--landing-shadow)] transition-colors hover:bg-primary-hover motion-safe:active:translate-y-0.5"
	>
		{free ? (user ? 'Lihat kursus' : 'Daftar gratis') : 'Simulasi pembayaran'}
		<ArrowRight class="size-5 shrink-0" aria-hidden="true" />
	</a>
	{#if !free}
		<p class="text-center text-sm text-muted-foreground">Tidak ada tagihan atau aktivasi paket.</p>
		<a
			href={learningPath}
			class="inline-flex items-center justify-center gap-2 border-t border-dashed border-foreground/25 pt-5 text-center text-sm font-bold hover:text-primary"
		>
			<CirclePlay class="size-5 shrink-0" aria-hidden="true" /> Coba modul gratis
		</a>
	{/if}
</aside>
