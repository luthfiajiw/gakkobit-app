<script lang="ts">
	import { soundEffectsEnabled } from '$lib/sound-effects';
	import { playMagicalVictory } from '../models/activity-reward-sounds';
	import GoldenGecko from './activity-golden-gecko.svelte';

	let { user, level, ondismiss }: { user: string; level: number; ondismiss: () => void } = $props();
	let ready = $state(false);
	let closing = $state(false);
	let reducedMotion = false;
	let exitTimer: number;

	function showCelebration(modal: HTMLDialogElement) {
		modal.showModal();
		reducedMotion = matchMedia('(prefers-reduced-motion: reduce)').matches;
		ready = reducedMotion;
		closing = false;
		const introTimer = reducedMotion ? undefined : window.setTimeout(() => (ready = true), 1800);
		const stopSound = soundEffectsEnabled(user) ? playMagicalVictory() : undefined;
		return () => {
			clearTimeout(introTimer);
			clearTimeout(exitTimer);
			stopSound?.();
			modal.close();
		};
	}

	function dismiss() {
		if (closing) return;
		closing = true;
		exitTimer = window.setTimeout(ondismiss, reducedMotion ? 0 : 220);
	}
</script>

<dialog
	class="level-celebration"
	aria-label="Level akun naik ke {level}"
	{@attach showCelebration}
	class:closing
	oncancel={(event) => {
		event.preventDefault();
		dismiss();
	}}
>
	<div class="celebration">
		<div class="emblem" aria-hidden="true">
			<div class="rays"></div>
			<div class="burst"></div>
			{#each Array(18).keys() as i (i)}
				<span
					class="spark"
					style:--angle="{i * 20}deg"
					style:--radius="{44 + ((i * 7) % 15)}%"
					style:--delay="{(i * 0.37) % 1.4}s"
					style:--size="{2 + ((i * 3) % 5)}%"
				></span>
			{/each}
			<GoldenGecko />
		</div>
		<h2>LEVEL UP!</h2>
		<p>Level Akun</p>
		<strong>{level}</strong>
	</div>
	<button
		type="button"
		aria-label="Lanjutkan"
		aria-disabled={!ready}
		onclick={() => ready && dismiss()}
	>
		{#if ready}<span>Ketuk untuk melanjutkan</span>{/if}
	</button>
</dialog>

<style>
	:global(html:has(dialog.level-celebration[open])) {
		overflow: hidden;
	}
	dialog {
		position: fixed;
		inset: 0;
		width: 100%;
		height: 100%;
		max-width: none;
		max-height: none;
		padding: 0;
		margin: 0;
		border: 0;
		overflow: hidden;
		overscroll-behavior: contain;
		text-align: center;
		color: #fff4b7;
		background: radial-gradient(ellipse at 50% 42%, #71350733, #120d21aa 80%), #100e17b8;
		backdrop-filter: blur(2px);
	}
	dialog[open] {
		display: grid;
		place-items: center;
	}
	dialog::backdrop {
		background: transparent;
	}
	.celebration {
		width: min(82vw, 47dvh, 390px);
		font-size: min(8.2vw, 4.7dvh, 39px);
		transform: translateY(-0.45em);
	}
	.emblem {
		position: relative;
		isolation: isolate;
		line-height: 0;
		filter: drop-shadow(0 0 0.24em #ffbf3666);
	}
	.emblem::before,
	.rays,
	.burst {
		content: '';
		position: absolute;
		z-index: -1;
		width: 182%;
		aspect-ratio: 1;
		left: -41%;
		top: 50%;
		translate: 0 -50%;
		border-radius: 50%;
		background: radial-gradient(#ffeb8a 0%, #ffaa1859 27%, transparent 65%);
	}
	.rays {
		background: repeating-conic-gradient(
			#ffe78580 0deg,
			transparent 3deg 11deg,
			#ffe29252 12deg,
			transparent 12.5deg 20deg
		);
		mask-image: radial-gradient(black 16%, transparent 68%);
	}
	.burst {
		opacity: 0;
		background: radial-gradient(white, #fff08b 20%, transparent 50%);
	}
	.spark {
		position: absolute;
		inset: 0;
		transform: rotate(var(--angle)) translateY(calc(-1 * var(--radius)));
		display: grid;
		place-items: center;
	}
	.spark::before {
		content: '';
		width: var(--size);
		aspect-ratio: 0.8;
		background: #fff8c8;
		clip-path: polygon(50% 0, 61% 37%, 100% 50%, 61% 63%, 50% 100%, 39% 63%, 0 50%, 39% 37%);
		transform: rotate(calc(-1 * var(--angle)));
	}
	h2,
	strong {
		position: relative;
		margin: 0;
		line-height: 1.12;
		font-size: 1.47em;
		font-weight: 950;
		letter-spacing: -0.04em;
		color: #ffdf68;
		background: linear-gradient(#ffffec 13%, #fff9bb 42%, #ffcd43 84%);
		background-clip: text;
		-webkit-text-fill-color: transparent;
		filter: drop-shadow(0 0.05em #9d5314) drop-shadow(0 0 0.25em #ffbf3259);
	}
	p {
		margin: 0.44em 0 0.2em;
		font-size: max(0.51em, 13px);
		font-weight: 650;
		letter-spacing: 0.04em;
	}
	strong {
		display: block;
		font-size: 2.95em;
		line-height: 1.04;
	}
	strong::before {
		content: '';
		position: absolute;
		inset: 0;
		margin: auto;
		width: 1em;
		height: 1em;
		border: 2px solid #fff3ac;
		border-radius: 50%;
		opacity: 0;
	}
	button {
		position: absolute;
		inset: 0;
		border: none;
		background: transparent;
		color: #fff9ea;
		font: inherit;
		font-size: clamp(13px, 2dvh, 16px);
		outline: none;
	}
	button:focus-visible span {
		text-decoration: underline;
		text-underline-offset: 0.25em;
	}
	button[aria-disabled='false'] {
		cursor: pointer;
	}
	button span {
		position: absolute;
		inset: auto 0 max(6dvh, env(safe-area-inset-bottom));
	}
	@media (prefers-reduced-motion: no-preference) {
		dialog[open] {
			animation: appear 0.3s;
			transition: opacity 0.22s;
		}
		dialog.closing {
			opacity: 0;
		}
		.rays {
			animation: spin 38s linear infinite;
		}
		.burst {
			animation: flash 0.55s 0.28s;
		}
		.spark {
			animation: gather 0.48s backwards;
		}
		.spark::before {
			animation: twinkle 1.7s var(--delay) ease-in-out infinite;
		}
		h2 {
			animation: bounce 0.45s 0.88s backwards;
		}
		p {
			animation: appear 0.3s 1.1s backwards;
		}
		strong {
			animation: bounce 0.52s 1.26s backwards;
		}
		strong::before {
			animation: ripple 0.48s 1.35s;
		}
		button span {
			animation:
				appear 0.3s,
				pulse 1.65s 0.3s ease-in-out infinite alternate;
		}
	}
	@keyframes appear {
		from {
			opacity: 0;
		}
	}
	@keyframes spin {
		to {
			rotate: 1turn;
		}
	}
	@keyframes flash {
		40% {
			opacity: 1;
		}
	}
	@keyframes gather {
		80% {
			transform: rotate(var(--angle));
		}
	}
	@keyframes twinkle {
		0%,
		100% {
			opacity: 0.18;
			scale: 0.45;
		}
		45% {
			opacity: 1;
			scale: 1.2;
		}
	}
	@keyframes bounce {
		0% {
			opacity: 0;
			scale: 0.45;
		}
		60% {
			scale: 1.14;
		}
		82% {
			scale: 0.96;
		}
	}
	@keyframes ripple {
		from {
			opacity: 0.8;
			scale: 0.5;
		}
		to {
			opacity: 0;
			scale: 2;
		}
	}
	@keyframes pulse {
		to {
			opacity: 0.55;
		}
	}
</style>
