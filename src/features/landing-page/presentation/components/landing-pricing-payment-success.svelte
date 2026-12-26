<script lang="ts">
	import { resolve } from '$app/paths';
	import { onMount } from 'svelte';
	import ArrowRight from '@lucide/svelte/icons/arrow-right';
	import scenery from '$lib/assets/images/landing-fuji.svg';
	import type { PricingDetail } from '../../domain/entities/landing-pricing.entity';
	import { formatRupiah } from '../utils/landing-pricing-format';

	interface Props {
		detail: PricingDetail;
		method: string;
		total: number;
	}

	let { detail, method, total }: Props = $props();
	let heading: HTMLHeadingElement;
	onMount(() => {
		heading.focus({ preventScroll: true });
		window.scrollTo({ top: 0, behavior: 'instant' });
	});
</script>

<section
	class="mx-auto max-w-2xl overflow-hidden rounded-3xl border border-foreground/15 bg-primary-foreground text-center"
>
	<div class="bg-(--landing-sky) pt-9">
		<h1
			bind:this={heading}
			tabindex="-1"
			class="px-4 text-3xl font-extrabold tracking-tight outline-none sm:text-5xl"
		>
			Simulasi <span class="text-primary">selesai!</span>
		</h1>
		<img src={scenery} width="1600" height="460" class="mt-3 w-full" alt="" />
	</div>
	<div class="p-6 sm:p-9">
		<h2 class="text-2xl font-extrabold tracking-tight">{detail.name}</h2>
		<p class="mt-2 font-semibold text-muted-foreground">{method} · {formatRupiah(total)}</p>
		<p class="mx-auto mt-5 max-w-md text-pretty text-muted-foreground">
			Ini hanya simulasi. Tidak ada biaya yang ditagih dan akses paket belum diaktifkan.
		</p>
		<div
			class="mt-7 flex flex-col justify-center gap-4 border-t-2 border-dashed border-(--landing-gold) pt-6 sm:flex-row"
		>
			<a
				href={resolve('/dashboard')}
				class="inline-flex min-h-12 items-center justify-center gap-2 rounded-full bg-primary px-6 font-bold text-primary-foreground shadow-[0_4px_0_var(--landing-shadow)] hover:bg-primary-hover"
			>
				Ke dashboard <ArrowRight class="size-5" aria-hidden="true" />
			</a>
			<a
				href={resolve('/')}
				class="inline-flex min-h-12 items-center justify-center rounded-full border-2 border-foreground/20 px-6 font-bold hover:border-foreground/50"
			>
				Kembali ke beranda
			</a>
		</div>
	</div>
</section>
