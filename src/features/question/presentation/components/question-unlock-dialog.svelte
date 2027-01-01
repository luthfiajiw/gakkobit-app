<script lang="ts">
	import { onMount } from 'svelte';
	import { resolve } from '$app/paths';
	import type { Pathname } from '$app/types';
	import { ArrowRight, ChevronRight, X } from '@lucide/svelte';
	import { Button } from '$lib/components/ui/button';
	import { soundEffectsEnabled } from '$lib/sound-effects';
	import { playPracticeUnlock } from '$features/activity/presentation/models/activity-reward-sounds';
	import type { PathNode } from '$features/belajar/domain/entities/belajar-path.entity';
	import { labels } from '$features/belajar/presentation/models/belajar-path.model';
	import { practiceVisuals } from '$features/belajar/presentation/models/belajar-practice-visuals.model';
	import GoldenUnlock from './question-golden-unlock.svelte';

	let {
		courseId,
		unlocked,
		moduleCompleted,
		user,
		celebrate
	}: {
		courseId: string;
		unlocked: PathNode[];
		moduleCompleted: boolean;
		user: string;
		celebrate: boolean;
	} = $props();

	let dialog: HTMLDialogElement;
	let trigger = $state<HTMLButtonElement | null>(null);
	let first = $state(true);
	let stopSound: (() => void) | undefined;
	const path = $derived(`/belajar?course=${courseId}`);

	onMount(() => {
		dialog.showModal();
		if (celebrate && soundEffectsEnabled(user)) stopSound = playPracticeUnlock();
		return () => stopSound?.();
	});

	function onClose() {
		first = false;
		stopSound?.();
		stopSound = undefined;
		trigger?.focus({ preventScroll: true });
	}
</script>

<Button bind:ref={trigger} class="mt-3" variant="outline" onclick={() => dialog.showModal()}>
	Lihat latihan yang terbuka
</Button>

<dialog
	bind:this={dialog}
	aria-labelledby="unlock-title unlock-summary"
	class:celebrating={first && celebrate}
	class="m-auto max-h-[90dvh] w-[min(40rem,100vw-2rem)] max-w-none flex-col overflow-hidden rounded-3xl border-2 border-foreground bg-card text-card-foreground shadow-[5px_6px_0_var(--foreground)] backdrop:bg-black/45 backdrop:backdrop-blur-xs open:flex"
	onclose={onClose}
>
	<Button
		class="absolute top-3 right-3 z-10"
		size="icon"
		variant="ghost"
		aria-label="Tutup"
		onclick={() => dialog.close()}
	>
		<X class="size-5" />
	</Button>
	<header class="shrink-0 text-center">
		<GoldenUnlock animate={first && celebrate} />
		<h3 id="unlock-title" class="mt-2 text-2xl font-extrabold tracking-tight sm:text-[1.75rem]">
			{moduleCompleted ? 'Modul selesai!' : 'Materi selesai!'}
		</h3>
		<p id="unlock-summary" class="mt-1 text-sm text-balance text-muted-foreground sm:text-base">
			Kerja bagus! Kamu berhasil membuka {unlocked.length} latihan baru.
		</p>
	</header>
	<div
		class="label flex items-center gap-3 text-xs font-bold tracking-widest text-muted-foreground uppercase after:h-px after:grow after:bg-border"
	>
		Latihan baru
	</div>
	<ul class="-mx-2 flex min-h-0 flex-col gap-4 overflow-y-auto overscroll-contain p-2 text-left">
		{#each unlocked as node, index (node.id)}
			{@const { icon: Icon, color } = practiceVisuals[node.type]}
			<li class="shrink-0" style:--tone={color} style:--delay="{450 + Math.min(index, 2) * 70}ms">
				<a
					href={resolve(`${path}&latihan=${node.id}` as Pathname)}
					class="flex min-h-20 items-center gap-3 rounded-2xl border-2 p-3 outline-offset-2 sm:gap-4 sm:px-4"
				>
					<span class="icon grid size-10 shrink-0 place-items-center rounded-xl sm:size-12">
						<Icon class="size-6" aria-hidden="true" />
					</span>
					<span class="min-w-0 grow">
						<span class="block text-xs font-extrabold tracking-wider uppercase">
							{labels[node.type]}
						</span>
						<span
							class="mt-1 block text-sm leading-snug font-bold wrap-anywhere text-card-foreground sm:text-base"
						>
							{node.title}
						</span>
					</span>
					<ChevronRight class="size-5 shrink-0" aria-hidden="true" />
				</a>
			</li>
		{/each}
	</ul>
	<footer class="grid shrink-0 gap-3 border-t min-[450px]:grid-cols-2">
		<Button class="h-11 rounded-xl font-bold" variant="outline" onclick={() => dialog.close()}>
			Kembali ke hasil
		</Button>
		<Button class="h-11 rounded-xl font-bold" href={resolve(path as Pathname)}>
			Buka Jalur Belajar <ArrowRight aria-hidden="true" />
		</Button>
	</footer>
</dialog>

<style>
	dialog {
		--space: clamp(1rem, 3dvh, 1.5rem);
		padding: var(--space) clamp(1rem, 4vw, 2rem) calc(var(--space) + 4px);
	}
	.label {
		margin: var(--space) 0 0.25rem;
	}
	ul {
		max-height: 18rem;
	}
	footer {
		margin-top: calc(var(--space) - 0.5rem);
		padding-top: var(--space);
	}
	a {
		color: color-mix(in oklch, var(--tone), var(--card-foreground) 30%);
		border-color: var(--tone);
		box-shadow: 2px 4px color-mix(in oklch, var(--tone) 65%, var(--card));
	}
	.icon,
	a:hover {
		background: color-mix(in oklch, var(--tone) 12%, var(--card));
	}
	a:hover {
		translate: 0 -2px;
	}
	a:active {
		translate: 0 4px;
		box-shadow: none;
	}
	@media (max-height: 520px), (max-height: 640px) and (max-width: 449px) {
		dialog {
			--space: 0.625rem;
		}
		header {
			display: grid;
			grid-template-columns: auto 1fr;
			align-items: center;
			text-align: left;
			padding-right: 2.5rem;
		}
		header :global(svg) {
			grid-row: span 2;
			max-width: 22vw;
			max-height: 4rem;
		}
		h3 {
			margin: 0;
			font-size: 1.125rem;
			line-height: 1.25;
		}
		p {
			font-size: 0.8125rem;
			margin: 0;
		}
		.label {
			display: none;
		}
	}
	@media (prefers-reduced-motion: no-preference) {
		dialog[open]::backdrop {
			animation: fade 250ms ease-out;
		}
		dialog[open] {
			animation: fade 150ms ease-out;
		}
		dialog.celebrating[open] {
			animation: pop 300ms 100ms cubic-bezier(0.2, 0.9, 0.35, 1.2) both;
		}
		.celebrating li {
			animation: enter 200ms var(--delay) both;
		}
		.celebrating li:focus-within {
			animation: none;
		}
		a {
			transition:
				translate 140ms,
				box-shadow 140ms,
				background 140ms;
		}
	}
	@keyframes fade {
		from {
			opacity: 0;
		}
	}
	@keyframes pop {
		from {
			opacity: 0;
			transform: translateY(12px) scale(0.92);
		}
	}
	@keyframes enter {
		from {
			opacity: 0;
			transform: translateY(8px);
		}
	}
</style>
