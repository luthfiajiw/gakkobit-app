<script lang="ts">
	import { viewportReveal } from '$lib/actions/viewport-reveal';
	import map from '$lib/assets/images/landing-map.svg';
	import shop from '$lib/assets/images/landing-shop.svg';
	import lantern from '$lib/assets/images/landing-lantern.svg';
	import daruma from '$lib/assets/images/landing-daruma.svg';

	const stops = [
		{
			art: map,
			title: 'Kursus bertahap',
			text: 'Pilih levelmu dan ikuti pelajaran dari huruf pertama hingga pola kalimat yang lebih rumit.'
		},
		{
			art: shop,
			title: 'Bekal berbahasa',
			text: 'Pelajari kosakata, kanji, dan tata bahasa (bunpou). Latih juga kemampuan membaca (dokkai) dan menyimak (choukai).'
		},
		{
			art: lantern,
			title: 'AI Sensei',
			text: 'Bingung kapan pakai wa atau ga? Tanyakan ke AI Sensei dalam bahasa Indonesia.'
		},
		{
			art: daruma,
			title: 'Latihan JLPT',
			text: 'Coba simulasi ujian dengan batas waktu dan cari tahu bagian yang perlu dilatih lagi.'
		}
	];
</script>

<section id="cara-belajar" class="mx-auto max-w-7xl scroll-mt-20 px-5 py-16 sm:px-10 sm:py-20">
	<h2 class="mb-10 text-center text-3xl font-extrabold tracking-tight text-balance sm:text-5xl">
		Rute belajarmu di <span class="text-primary">Gakkobit</span>
	</h2>
	<ol class="relative grid gap-y-9 md:grid-cols-4">
		{#each stops as stop, index (stop.title)}
			<li class="relative flex items-center gap-3 pl-5 md:flex-col md:gap-0 md:px-3 md:text-center">
				<img
					src={stop.art}
					alt=""
					loading="lazy"
					width="160"
					height="144"
					class="w-1/4 shrink-0 sm:w-32 md:w-40"
					use:viewportReveal={{ once: true, delay: index * 80, distance: 14 }}
				/>
				<span
					class="station absolute left-0 size-4 rounded-full border-4 border-primary bg-background md:static md:my-6"
					aria-hidden="true"
				></span>
				<div>
					<h3 class="mb-2 text-lg font-bold tracking-tight lg:text-xl">{stop.title}</h3>
					<p class="mx-auto max-w-96 text-sm leading-relaxed text-muted-foreground lg:text-base">
						{stop.text}
					</p>
				</div>
			</li>
		{/each}
	</ol>
</section>

<style>
	li:not(:last-child)::before {
		content: '';
		position: absolute;
		left: 6px;
		top: 0;
		bottom: -2.25rem;
		border-left: 4px dashed var(--landing-gold);
	}
	li:first-child::before {
		top: 50%;
	}
	li:last-child::before {
		content: '';
		position: absolute;
		left: 6px;
		top: 0;
		bottom: 50%;
		border-left: 4px dashed var(--landing-gold);
	}
	@media (min-width: 48rem) {
		li:not(:last-child)::before,
		li:last-child::before {
			content: none;
		}
		ol::before {
			content: '';
			position: absolute;
			inset: 10.875rem 12.5% auto;
			border-top: 4px dashed var(--landing-gold);
		}
	}
</style>
