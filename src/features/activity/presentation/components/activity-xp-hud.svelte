<script lang="ts">
	import { Flame, Target, Zap } from '@lucide/svelte';
	import { untrack } from 'svelte';
	import { soundEffectsEnabled } from '$lib/sound-effects';
	import { playSoftEnergy } from '../models/activity-reward-sounds';
	import {
		beforeAward,
		levelFrame,
		type LevelProgress,
		type XpCombo
	} from '../models/activity-xp-toast.model';

	let {
		user,
		combo,
		previous,
		target,
		onfinish
	}: {
		user: string;
		combo: XpCombo;
		previous?: LevelProgress;
		target: Promise<LevelProgress | null>;
		onfinish: () => void;
	} = $props();

	let position = $state.raw<LevelProgress | undefined>(untrack(() => previous));
	let today = $state(untrack(() => Math.max(0, combo.today_xp - combo.xp_awarded)));
	let settled = $state(false);
	let leaving = $state(false);
	let celebrating = $state(false);
	let goalShown = false;
	let daily = $derived(
		combo.daily_xp_goal > 0 ? Math.min(100, (100 * today) / combo.daily_xp_goal) : 0
	);
	let progress = $derived(position ? (100 * position.current_xp) / position.required_xp : daily);
	let compact = $derived(combo.compact && !celebrating);

	$effect(() => {
		const award = combo;
		const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
		const startTime = performance.now();
		const startToday = untrack(() => today);
		const current = untrack(() => position);
		const goal = award.goalJustMet && !goalShown;
		const intro = reduced ? 0 : award.compact ? 240 : award.count > 1 ? 420 : 800;
		let active = true;
		let frame: number, exit: number, hide: number;
		let stopSound: (() => void) | undefined;
		leaving = false;
		settled = false;
		celebrating = false;

		function animate(end: LevelProgress | null) {
			if (!active) return;
			clearTimeout(deadline);
			const from = end && (current ?? beforeAward(end, award.xp_awarded));
			position = from ?? undefined;
			const jumps = from && end ? Math.max(0, end.level - from.level) : 0;
			const delay = Math.max(0, intro - (performance.now() - startTime));
			const fill = reduced ? 0 : (award.compact ? 540 : 1000) + jumps * 400;
			const fillStart = performance.now() + delay;
			if (soundEffectsEnabled(user)) stopSound = playSoftEnergy(delay, fill, award.compact, goal);

			function draw(now: number) {
				const fraction = fill ? Math.max(0, Math.min(1, (now - fillStart) / fill)) : 1;
				if (fraction > 0) {
					today = startToday + (award.today_xp - startToday) * fraction;
					if (from && end) position = levelFrame(from, end, fraction);
				}
				if (fraction < 1) {
					frame = requestAnimationFrame(draw);
					return;
				}
				settled = true;
				if (goal) {
					goalShown = true;
					celebrating = true;
				}
				const hold = (award.compact ? 1050 : 1700) + (goal ? 1500 : 0);
				exit = window.setTimeout(() => {
					leaving = true;
					hide = window.setTimeout(onfinish, reduced ? 0 : 300);
				}, hold);
			}
			frame = requestAnimationFrame(draw);
		}

		// A slow level request must not pin the notification over the next exercise.
		let expired = false;
		const deadline = window.setTimeout(() => {
			expired = true;
			animate(null);
		}, 1800);
		void target.then((end) => {
			if (!expired) animate(end);
		});
		return () => {
			active = false;
			clearTimeout(deadline);
			cancelAnimationFrame(frame);
			clearTimeout(exit);
			clearTimeout(hide);
			stopSound?.();
		};
	});
</script>

<aside
	class="hud"
	class:compact
	class:leaving
	class:celebrating
	class:settled
	aria-label="Hadiah XP"
>
	<div class="badge" style:--daily="{daily}%" aria-hidden="true">
		{#if position}
			{#key position.level}
				<span class="level">
					<small>LV</small>
					{position.level}
				</span>
			{/key}
		{:else}
			<Zap size={22} fill="currentColor" />
		{/if}
	</div>
	<div class="stats">
		<div class="line" role="status" aria-atomic="true">
			<span class="label">{celebrating ? 'Target harian tercapai!' : combo.label}</span>
			{#if combo.count > 1}<span class="combo">Combo ×{combo.count}</span>{/if}
			{#key combo.count}
				<strong class:repeat={combo.count > 1}>
					<Zap size={16} fill="currentColor" aria-hidden="true" />+{combo.xp_awarded} XP
				</strong>
			{/key}
		</div>
		{#if position || combo.daily_xp_goal > 0}
			<div
				class="track"
				role="progressbar"
				aria-label={position ? `Progres level ${position.level}` : 'Target harian'}
				aria-valuenow={Math.round(position?.current_xp ?? Math.min(today, combo.daily_xp_goal))}
				aria-valuemin="0"
				aria-valuemax={position?.required_xp ?? combo.daily_xp_goal}
			>
				<div class="fill" class:full={progress >= 100} style:width="{progress}%">
					<span class="tip"></span>
				</div>
				{#key combo.count}
					<span class="energy" class:repeat={combo.count > 1} aria-hidden="true">
						{#each Array(5).keys() as i (i)}
							<i style:--i={i}></i>
						{/each}
					</span>
				{/key}
			</div>
		{/if}
		<div class="line meta">
			{#if position}
				<span>{Math.round(position.current_xp)} / {position.required_xp} XP</span>
			{/if}
			{#if celebrating && combo.current_streak > 0}
				<span class="daily">
					<Flame size={15} fill="currentColor" aria-hidden="true" />Streak {combo.current_streak} hari
				</span>
			{:else}
				<span class="daily">
					<Target size={13} aria-hidden="true" />Harian {Math.round(today)}{combo.daily_xp_goal > 0
						? `/${combo.daily_xp_goal}`
						: ''} XP
				</span>
			{/if}
		</div>
	</div>
	{#if celebrating}
		<div class="confetti" aria-hidden="true">
			{#each Array(20).keys() as i (i)}
				<i
					style:left="{(i * 37) % 100}%"
					style:--drift="{((i * 23) % 90) - 45}px"
					style:--delay="{(i * 31) % 240}ms"
				></i>
			{/each}
		</div>
	{/if}
</aside>

<style>
	.hud {
		--xp: color-mix(in oklab, var(--palette-clay) 48%, var(--dusk-100));
		--hud-border: color-mix(in oklab, var(--palette-clay) 65%, transparent);
		--intro: 0.3s;
		position: fixed;
		z-index: 100;
		inset: max(16px, env(safe-area-inset-top)) 0 auto;
		margin: auto;
		pointer-events: none;
		width: min(390px, calc(100vw - 24px));
		display: flex;
		align-items: center;
		gap: 15px;
		padding: 14px 18px 14px 14px;
		border: 1px solid var(--hud-border);
		border-radius: 20px;
		color: var(--dusk-50);
		background:
			radial-gradient(
				ellipse at 100% 0%,
				color-mix(in oklab, var(--palette-ember) 48%, transparent),
				transparent 70%
			),
			color-mix(in oklab, var(--palette-plum) 96%, transparent);
		backdrop-filter: blur(6px);
		box-shadow:
			inset 0 1px color-mix(in oklab, var(--palette-lilac) 12%, transparent),
			0 10px 28px color-mix(in oklab, var(--palette-plum) 25%, transparent),
			0 2px 6px color-mix(in oklab, var(--palette-plum) 15%, transparent);
		font-variant-numeric: tabular-nums;
		line-height: 1.25;
	}
	.badge {
		width: 60px;
		aspect-ratio: 1;
		flex: none;
		border-radius: 50%;
		display: grid;
		place-items: center;
		background: conic-gradient(
			var(--dusk-300),
			var(--palette-mist) var(--daily),
			var(--dusk-700) var(--daily)
		);
		color: var(--palette-mist);
	}
	.badge::before,
	.level,
	.badge :global(svg) {
		grid-area: 1 / 1;
	}
	.badge::before {
		content: '';
		width: calc(100% - 8px);
		aspect-ratio: 1;
		border-radius: 50%;
		background: linear-gradient(var(--dusk-700), var(--dusk-900));
		border: 2px solid var(--palette-plum);
	}
	.level {
		position: relative;
		text-align: center;
		font-size: 23px;
		font-weight: 850;
		line-height: 1;
		color: var(--dusk-50);
	}
	small {
		display: block;
		margin-bottom: 2px;
		font-size: 10px;
		letter-spacing: 0.1em;
		color: var(--palette-mist);
	}
	.stats {
		flex: 1;
		min-width: 0;
	}
	.line {
		display: flex;
		align-items: center;
		gap: 6px;
		font-weight: 700;
		font-size: 14px;
		white-space: nowrap;
	}
	.label {
		overflow: hidden;
		text-overflow: ellipsis;
	}
	strong,
	.daily {
		display: flex;
		align-items: center;
		gap: 4px;
	}
	strong {
		margin-left: auto;
		color: var(--xp);
		font-size: 19px;
		font-weight: 850;
		letter-spacing: -0.04em;
	}
	.combo {
		background: color-mix(in oklab, var(--palette-clay) 20%, transparent);
		color: var(--dusk-200);
		font-size: 10px;
		padding: 3px 6px;
		border-radius: 7px;
	}
	.track {
		position: relative;
		height: 10px;
		margin: 9px 0;
		border-radius: 9px;
		background: var(--dusk-700);
		box-shadow: inset 0 1px 2px var(--palette-plum);
	}
	.fill {
		position: relative;
		height: 100%;
		border-radius: inherit;
		background: linear-gradient(90deg, var(--palette-clay), var(--xp));
		box-shadow:
			inset 0 1px color-mix(in oklab, var(--dusk-100) 45%, transparent),
			0 0 10px color-mix(in oklab, var(--palette-clay) 40%, transparent);
	}
	.tip {
		position: absolute;
		right: 0;
		top: 0;
		height: 100%;
		width: min(100%, 6px);
		background: var(--dusk-100);
		border-radius: inherit;
		box-shadow: 0 0 10px var(--xp);
	}
	.meta {
		justify-content: space-between;
		font-size: 12px;
		font-weight: 550;
		color: var(--palette-lilac);
	}
	.daily,
	.celebrating .label {
		color: var(--palette-mist);
	}
	.celebrating {
		border-color: var(--palette-mist);
	}
	.celebrating .label {
		white-space: normal;
		text-wrap: balance;
	}
	.celebrating .combo {
		position: absolute;
		bottom: -10px;
		left: 50%;
		translate: -50%;
		padding-inline: 10px;
		border: 1px solid var(--hud-border);
		border-radius: 12px;
		background: var(--palette-ember);
	}
	.celebrating .badge {
		box-shadow: 0 0 18px color-mix(in oklab, var(--palette-mist) 60%, transparent);
	}
	.compact {
		--intro: 0.1s;
		max-width: 312px;
		gap: 10px;
		padding: 8px 13px 8px 9px;
		border-radius: 16px;
	}
	.compact .badge {
		width: 43px;
	}
	.compact small {
		font-size: 8px;
	}
	.compact .level {
		font-size: 16px;
	}
	.compact .line {
		font-size: 12px;
	}
	.compact strong {
		font-size: 15px;
	}
	.compact .track {
		margin: 5px 0;
		height: 6px;
	}
	.compact .meta {
		font-size: 10px;
	}
	@media (max-width: 385px) {
		.hud {
			gap: 9px;
			padding: 10px 12px;
		}
		.badge {
			width: 48px;
		}
		.level {
			font-size: 19px;
		}
		.line {
			font-size: 12px;
		}
		strong {
			font-size: 16px;
		}
		.meta {
			font-size: 10px;
		}
	}
	@media (prefers-reduced-motion: no-preference) {
		.hud {
			animation: enter var(--intro) both;
			transition:
				opacity 0.3s,
				translate 0.3s;
		}
		.hud.leaving {
			translate: 0 -140%;
			opacity: 0;
		}
		.level,
		strong {
			animation: pop 0.3s backwards;
		}
		strong {
			animation-delay: var(--intro);
		}
		strong.repeat {
			animation-delay: 0s;
		}
		.energy {
			position: absolute;
			inset: 0;
			--wait: 0.5s;
		}
		.energy.repeat {
			--wait: 0.1s;
		}
		.compact .energy {
			--wait: 0s;
		}
		.energy i {
			position: absolute;
			right: 8%;
			top: -22px;
			width: 5px;
			height: 5px;
			border-radius: 50%;
			background: var(--xp);
			box-shadow: 0 0 7px var(--xp);
			animation: absorb 0.26s calc(var(--wait) + var(--i) * 0.02s) both;
		}
		.full {
			filter: brightness(1.45);
		}
		.tip::after,
		.tip::before {
			content: '';
			position: absolute;
			width: 12px;
			height: 12px;
			background: var(--dusk-50);
			clip-path: polygon(50% 0, 62% 38%, 100% 50%, 62% 62%, 50% 100%, 38% 62%, 0 50%, 38% 38%);
			opacity: 0;
		}
		.settled .tip::after {
			animation: sparkle 0.45s;
		}
		.settled .tip::before {
			left: -12px;
			animation: sparkle 0.38s 0.09s;
		}
		.settled .fill {
			animation: glow 0.48s;
		}
		.confetti {
			position: absolute;
			inset: 0;
		}
		.confetti i {
			position: absolute;
			top: 40%;
			width: 5px;
			height: 9px;
			border-radius: 2px;
			background: var(--palette-mist);
			animation: burst 1s var(--delay) both;
		}
		.confetti i:nth-child(3n) {
			background: var(--xp);
		}
		.confetti i:nth-child(3n + 1) {
			background: var(--palette-lilac);
		}
	}
	@keyframes enter {
		from {
			transform: translateY(-130%);
		}
		75% {
			transform: translateY(5px);
		}
	}
	@keyframes pop {
		from {
			scale: 0.45;
			opacity: 0;
		}
		62% {
			scale: 1.17;
		}
	}
	@keyframes absorb {
		0% {
			opacity: 0;
		}
		35% {
			opacity: 1;
			transform: translateY(calc(var(--i) * 4px - 9px));
		}
		100% {
			opacity: 0;
			right: calc(28% + var(--i) * 15%);
			transform: translateY(24px);
		}
	}
	@keyframes sparkle {
		40% {
			opacity: 1;
		}
		100% {
			transform: translateY(-17px) rotate(90deg) scale(0.4);
		}
	}
	@keyframes glow {
		35% {
			box-shadow: 0 0 20px color-mix(in oklab, var(--palette-clay) 70%, transparent);
			filter: brightness(1.4);
		}
	}
	@keyframes burst {
		0% {
			opacity: 0;
		}
		30% {
			opacity: 1;
			transform: translate(var(--drift), -52px) rotate(135deg);
		}
		100% {
			opacity: 0;
			transform: translate(calc(var(--drift) * 2), 90px) rotate(510deg);
		}
	}
</style>
