<script lang="ts">
	import type { Snippet } from 'svelte';
	import blossom from '$lib/assets/images/landing-sakura.svg';

	let { startLearning }: { startLearning: Snippet } = $props();
</script>

<section
	class="relative flex flex-col items-center gap-7 overflow-hidden bg-linear-to-b from-(--landing-sky) to-background px-6 py-20 text-center sm:py-24"
>
	<img
		src={blossom}
		alt=""
		loading="lazy"
		class="absolute top-0 left-0 w-[22%] max-w-sm -scale-x-100"
	/>
	<img src={blossom} alt="" loading="lazy" class="absolute top-0 right-0 w-[22%] max-w-sm" />
	<h2 class="relative text-3xl font-extrabold tracking-tight text-balance sm:text-5xl">
		Siap berangkat?
	</h2>
	{@render startLearning()}
</section>
