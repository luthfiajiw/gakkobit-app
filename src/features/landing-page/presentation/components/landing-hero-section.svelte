<script lang="ts">
	import type { Snippet } from 'svelte';
	import ArrowDown from '@lucide/svelte/icons/arrow-down';
	import scenery from '$lib/assets/images/landing-fuji.svg';
	import blossom from '$lib/assets/images/landing-sakura.svg';

	let { startLearning }: { startLearning: Snippet } = $props();
</script>

<section
	id="beranda"
	class="relative isolate flex flex-col items-center overflow-hidden pt-17 text-center sm:pt-20"
>
	<div class="sky pointer-events-none absolute inset-0 -z-10" aria-hidden="true">
		<svg
			viewBox="0 0 1600 500"
			preserveAspectRatio="none"
			class="absolute top-20 h-[62%] w-full"
			fill="#fffef5"
		>
			<defs>
				<path
					id="cloud"
					d="M0 82q18-21 56-18 10-25 46-24C123 2 174-8 209 19q12 9 19 25 42-3 56 15 56 2 75 16L196 78l47 6H13zM254 91h52l-33 4zM138 95h87l-55 4z"
				/>
			</defs>
			<g class="clouds">
				<use href="#cloud" transform="translate(-76 63) scale(1.22)" />
				<use href="#cloud" transform="translate(278 23) scale(.37)" />
				<use href="#cloud" transform="translate(1210 182) scale(1.5)" />
				<use href="#cloud" transform="translate(1110 251) scale(.46)" />
				<use href="#cloud" transform="translate(28 233) scale(.54)" />
			</g>
			<g
				fill="none"
				stroke="#456578"
				stroke-width="3.5"
				stroke-linecap="round"
				stroke-linejoin="round"
			>
				<path
					d="M280 207q14-2 22 7 4-13 20-17m9 40q10-1 17 6 3-10 15-13m789-172q10-1 16 5 3-8 13-10"
				/>
			</g>
		</svg>
		<img src={blossom} alt="" class="absolute top-15 -right-2 w-[24%] sm:top-18" />
		{#each [7, 17, 25, 76, 83, 92] as x, i (x)}
			<span
				class="petal"
				style:left="{x}%"
				style:top="{[34, 19, 40, 15, 40, 30][i]}%"
				style:--tilt="{i * 65}deg"
				style:animation-delay="{i * 120}ms"
			></span>
		{/each}
	</div>

	<div
		class="landing-hero-content relative z-10 mx-auto flex w-full flex-col items-center px-4 pt-12 sm:pt-10 lg:pt-12"
	>
		<h1 class="font-extrabold tracking-[-0.045em]">
			Belajar <span class="block min-[35rem]:inline">bahasa Jepang,</span>
			<br class="hidden min-[35rem]:inline" />
			<span class="relative inline-block text-primary">
				sesuai ritmemu.
				<svg
					aria-hidden="true"
					class="absolute right-0 -bottom-[0.15em] h-[0.22em] w-[58%]"
					viewBox="0 0 290 18"
					preserveAspectRatio="none"
				>
					<path
						fill="var(--landing-gold)"
						d="M1 14C45-2 205-5 272 7l-12 1 30 7C183 7 105 10 5 18Z"
					/>
				</svg>
			</span>
		</h1>
		<p
			class="mt-7 max-w-[35rem] text-base leading-relaxed font-medium text-balance text-muted-foreground sm:mt-8 sm:text-lg"
		>
			Baru kenal hiragana atau sedang mengejar JLPT N1? Mulai dari levelmu, lalu berlatih sedikit
			demi sedikit.
		</p>
		<div class="mt-7 flex flex-wrap items-center justify-center gap-4 sm:mt-8">
			{@render startLearning()}
			<a
				href="#cara-belajar"
				class="inline-flex min-h-13 items-center justify-center gap-2 rounded-full border-2 border-foreground/20 bg-background px-6 font-bold shadow-[0_3px_0_#21385025] hover:border-foreground/50"
			>
				Cara belajar <ArrowDown class="size-[18px]" aria-hidden="true" />
			</a>
		</div>
	</div>
	<img
		src={scenery}
		alt="Kereta merah melintasi desa di kaki Gunung Fuji saat sakura bermekaran"
		class="panorama w-full max-w-none"
		fetchpriority="high"
		width="1600"
		height="460"
	/>
</section>

<style>
	.sky {
		background: linear-gradient(var(--landing-sky) 15%, #e6f6f7 48%, #fff3ce 78%);
	}
	h1 {
		font-size: clamp(2rem, 7.9vw, 5rem);
		line-height: 1.04;
	}
	.panorama {
		min-width: 60rem;
		margin-top: clamp(-6rem, 18rem - 25vw, 0rem);
	}
	.petal {
		position: absolute;
		width: clamp(8px, 1vw, 18px);
		aspect-ratio: 1.7;
		border-radius: 90% 12% 90% 12%;
		background: #ff9aab;
		rotate: var(--tilt);
	}
	@media (max-width: 48rem) {
		.panorama {
			margin-left: 7rem;
		}
		.sky svg {
			height: 25%;
		}
	}
	@media (max-width: 80rem) {
		.sky img {
			width: 16%;
		}
		.sky svg g:not(.clouds) {
			display: none;
		}
	}
	@media (width < 35rem) {
		.sky img {
			width: 25%;
		}
		.sky svg {
			top: 4rem;
		}
		h1 {
			font-size: clamp(2.25rem, 10.6vw, 3.5rem);
		}
		.petal:nth-last-child(3),
		.petal:nth-last-child(4) {
			display: none;
		}
	}
	@media (prefers-reduced-motion: no-preference) {
		.clouds {
			animation: drift 4.8s ease-out;
		}
		.petal {
			animation: flutter 3.8s ease-in-out both;
		}
		@keyframes drift {
			from {
				transform: translateX(-38px);
			}
		}
		@keyframes flutter {
			from {
				transform: translateY(-3rem) rotate(-85deg);
				opacity: 0;
			}
			50% {
				transform: translate(12px, -1rem) rotate(18deg);
				opacity: 1;
			}
		}
	}
</style>
