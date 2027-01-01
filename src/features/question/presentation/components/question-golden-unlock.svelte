<script lang="ts">
	let { animate }: { animate: boolean } = $props();
</script>

<svg viewBox="0 0 340 156" aria-hidden="true" class:animate>
	<circle cx="170" cy="78" r="77" fill="#ffbd21" opacity=".09" />
	<circle cx="170" cy="78" r="60" fill="#ffbd21" opacity=".17" />
	<g stroke="#efa31a" stroke-width="3.5" stroke-linecap="round">
		<path d="M109 41l-10-6m3 42H86m23 37-10 6m130-79 10-6m-3 42h16m-23 37 10 6" />
	</g>
	<g class="lock" stroke="#492337" stroke-linejoin="round" stroke-linecap="round">
		<g class="shackle" fill="none">
			<path d="M147 77V42a23 23 0 0 1 46 0" stroke-width="17" />
			<path d="M147 77V42a23 23 0 0 1 46 0" stroke="#f9b61e" stroke-width="10" />
			<path d="M145 44a25 25 0 0 1 28-27" stroke="#fff2a9" stroke-width="3.5" />
		</g>
		<rect x="131" y="68" width="82" height="63" rx="14" stroke-width="4" fill="#492337" />
		<rect x="128" y="64" width="82" height="63" rx="14" stroke-width="4" fill="#f2980e" />
		<rect x="130" y="66" width="78" height="53" rx="12" fill="#ffcd32" stroke="none" />
		<path d="M137 82q0-9 9-9h45" fill="none" stroke="#fff1a1" stroke-width="5" />
		<path d="M164 96a9 9 0 1 1 10 0l3 13h-16z" fill="#492337" stroke-width="2" />
	</g>
	<g class="stars" fill="#ffc329" stroke="#aa5914" stroke-width="2" stroke-linejoin="round">
		<path d="M81 19q2 16 16 18-14 2-16 18-2-16-16-18 14-2 16-18Z" />
		<path d="M264 83q2 16 16 18-14 2-16 18-2-16-16-18 14-2 16-18Z" />
		<path d="M215 10q1 10 11 12-10 2-11 12-2-10-11-12 9-2 11-12Z" />
	</g>
	<g stroke-linecap="round" stroke-width="6">
		<path d="M51 77l-8 6m237-45 8-7" stroke="#239c81" />
		<path d="M117 11l4 7m179 49 9 4M73 110l7 7" stroke="#df595d" />
		<path d="M36 37l6 7m187 90 5-6" stroke="#935bdc" />
	</g>
	{#if animate}
		<g class="confetti">
			{#each Array(20).keys() as i (i)}
				<rect
					x="167"
					y="72"
					width="6"
					height="11"
					rx="2"
					fill={['#f1a418', '#279d86', '#935bdc', '#df595d'][i % 4]}
					style:--x="{(i % 2 ? -1 : 1) * (75 + ((i * 37) % 90))}px"
					style:--y="{((i * 53) % 140) - 65}px"
					style:--delay="{350 + (i % 5) * 35}ms"
				/>
			{/each}
		</g>
	{/if}
</svg>

<style>
	svg {
		margin: auto;
		height: clamp(6rem, 21dvh, 10rem);
		max-width: 100%;
	}
	.confetti {
		opacity: 0;
	}
	@media (prefers-reduced-motion: no-preference) {
		.animate .lock {
			transform-origin: center;
			animation: bounce 380ms 220ms both;
		}
		.animate .shackle {
			animation: unlock 220ms 340ms both;
		}
		.animate .stars {
			transform-origin: center;
			animation: bounce 400ms 420ms both;
		}
		.confetti {
			opacity: 1;
		}
		.confetti rect {
			transform-origin: center;
			animation: burst 710ms var(--delay) ease-out both;
		}
	}
	@keyframes unlock {
		from {
			transform: translateY(21px);
		}
		65% {
			transform: translateY(-4px);
		}
	}
	@keyframes bounce {
		from {
			transform: scale(0.6);
			opacity: 0;
		}
		65% {
			transform: scale(1.08);
		}
	}
	@keyframes burst {
		from {
			opacity: 0;
		}
		20%,
		60% {
			opacity: 1;
		}
		to {
			transform: translate(var(--x), var(--y)) rotate(270deg);
			opacity: 0;
		}
	}
</style>
