<script lang="ts">
	import Check from '@lucide/svelte/icons/check';
	import { viewportReveal } from '$lib/actions/viewport-reveal';
	import map from '$lib/assets/images/landing-map.svg';

	let { points }: { points: string[] } = $props();
</script>

<section
	class="landing-reveal rounded-3xl bg-(--landing-sky)/55 p-6 sm:p-8"
	use:viewportReveal={{ once: true, delay: 200 }}
>
	<div class="flex items-center justify-between gap-3">
		<h2 class="text-2xl font-extrabold tracking-tight">Bekal belajar</h2>
		<img src={map} width="80" height="72" alt="" loading="lazy" />
	</div>
	{#if points?.length}
		<h3 class="mt-4 font-bold">Isi paket</h3>
		<ul class="mt-3 flex flex-col gap-2 text-sm leading-relaxed">
			{#each points as point (point)}
				<li class="flex gap-2">
					<Check class="mt-0.5 size-4 shrink-0 text-primary" aria-hidden="true" />{point}
				</li>
			{/each}
		</ul>
	{/if}
	<h3 class="mt-6 font-bold">Apa yang perlu disiapkan?</h3>
	<p class="mt-2 text-sm leading-relaxed text-muted-foreground">
		Siapkan ponsel atau laptop dan koneksi internet. Kamu bisa belajar mandiri kapan saja. Coba
		sisihkan 15–30 menit setiap hari.
	</p>
	<h3 class="mt-6 font-bold">Cocok untuk siapa?</h3>
	<p class="mt-2 text-sm leading-relaxed text-muted-foreground">
		Untuk kamu yang ingin kuliah, magang, atau bekerja di Jepang, maupun yang ingin menikmati anime
		dan manga dalam bahasa aslinya.
	</p>
</section>
