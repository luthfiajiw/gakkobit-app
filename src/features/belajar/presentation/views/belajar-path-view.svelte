<script lang="ts">
	import { goto, invalidateAll } from '$app/navigation';
	import { resolve } from '$app/paths';
	import type { Pathname } from '$app/types';
	import { tick, onMount } from 'svelte';
	import { BookOpen, Trophy, Lock, Check, ArrowDown, Flame, Layers } from '@lucide/svelte';
	import { Button } from '$lib/components/ui/button';
	import * as Card from '$lib/components/ui/card';
	import { Progress } from '$lib/components/ui/progress';
	import * as Select from '$lib/components/ui/select';
	import { learningPathRepository } from '$dependencies/belajar.dependency';
	import type {
		ActivityXpSummary,
		ActivityTodaySummary
	} from '$features/activity/domain/entities/activity.entity';
	import Level from '$features/activity/presentation/components/activity-level-progress.svelte';
	import type { LearningPath, PathNode } from '../../domain/entities/belajar-path.entity';
	import { labels, offset, pathActivities, prerequisiteQuery } from '../models/belajar-path.model';
	import { practiceVisuals } from '../models/belajar-practice-visuals.model';
	import Landscape from '../components/belajar-landscape.svelte';
	let {
		path,
		xp,
		today,
		due,
		celebrate,
		focus
	}: {
		path: LearningPath;
		xp: ActivityXpSummary | null;
		today: ActivityTodaySummary | null;
		due: number;
		celebrate: boolean;
		focus?: string | null;
	} = $props();
	const course = $derived(path.courses.find((c) => c.id === path.course_id));
	const courseOptions = $derived(
		path.courses.map(({ id, level, title }) => ({ value: id, label: `${level.code} · ${title}` }))
	);
	const map = (id: string) => `/belajar?course=${id}` as Pathname;
	let selected = $state<PathNode>();
	let dialog: HTMLDialogElement;
	let busy = $state(false);
	let failure = $state('');
	let header: HTMLElement;
	let headerHeight = $state(0);
	let scrollingDown = $state(false);
	let pickerOpen = $state(false);
	let scrollport: HTMLElement | null;

	function center(id?: string | null) {
		const el = id
			? document.getElementById(`practice-${id}`)
			: document.querySelector('[aria-current="step"]');
		if (!el) return;
		const bounds = scrollport?.getBoundingClientRect();
		const banner = el.closest('.module')?.querySelector('.banner');
		const visibleTop = Math.max(
			bounds?.top ?? 0,
			header.getBoundingClientRect().bottom,
			banner?.getBoundingClientRect().bottom ?? 0
		);
		const top = el.getBoundingClientRect().top;
		if (top < visibleTop || top > (bounds?.bottom ?? window.innerHeight) - 150)
			el.scrollIntoView({ block: 'center' });
	}
	onMount(() => {
		scrollport = header.closest('[data-app-scroll]');
		const container = scrollport;
		let previous = Math.max(0, container?.scrollTop ?? 0);
		function trackScroll(this: HTMLElement) {
			const current = Math.max(0, this.scrollTop);
			if (current === previous) return;
			scrollingDown = current > previous;
			previous = current;
		}
		container?.addEventListener('scroll', trackScroll, { passive: true });
		center(focus);
		if (focus) {
			const target = pathActivities(path).find((node) => node.id === focus);
			if (target?.status === 'locked') void open(target);
		}
		return () => container?.removeEventListener('scroll', trackScroll);
	});
	async function open(node: PathNode) {
		selected = node;
		failure = '';
		await tick();
		dialog.showModal();
	}
	async function launch(node: PathNode, skip = false) {
		busy = true;
		try {
			if (skip) await learningPathRepository.action(node.id, 'skip');
			dialog.close();
			if (skip) {
				await invalidateAll();
				await tick();
				center();
			} else await goto(resolve(`${map(path.course_id)}&latihan=${node.id}` as Pathname));
		} catch {
			failure = 'Gagal memperbarui latihan. Coba lagi.';
		} finally {
			busy = false;
		}
	}
</script>

<div
	class="mx-auto grid max-w-5xl items-start gap-6 px-4 pt-7 pb-5 [--path-sticky-gap:1rem] lg:grid-cols-[1fr_17rem] lg:gap-10 lg:px-8"
>
	<main
		class="isolate min-w-0"
		class:header-hidden={scrollingDown && !pickerOpen}
		style:--path-header-height={`${headerHeight}px`}
	>
		<header
			class="path-header bg-app-background"
			bind:this={header}
			bind:offsetHeight={headerHeight}
		>
			<div class="mb-5 flex flex-wrap items-center justify-between gap-3">
				<h1 class="text-2xl font-extrabold tracking-tight">Jalur Belajar</h1>
				<a
					class="rounded-xl border px-3 py-2 text-sm font-bold text-primary-ink"
					href={resolve(`${map(path.course_id)}&tab=latihan` as Pathname)}
				>
					Latihan Saya
				</a>
			</div>
			{#if course}
				<Select.Root
					type="single"
					items={courseOptions}
					value={path.course_id}
					bind:open={pickerOpen}
					onValueChange={(id) => goto(resolve(map(id)))}
				>
					<Select.Trigger aria-label="Pilih kursus" class="w-full">
						<Select.Value />
					</Select.Trigger>
					<Select.Content>
						{#each courseOptions as option (option.value)}
							<Select.Item {...option} />
						{/each}
					</Select.Content>
				</Select.Root>
				<div class="my-3 flex flex-wrap items-center justify-between gap-2 text-sm">
					<span>
						{path.summary.completed_activities}/{path.summary.total_activities} latihan selesai · {path
							.summary.unlocked_activities} terbuka
					</span>
					<a class="font-bold text-primary-ink" href={resolve(`/courses/${course.id}`)}>
						Detail kursus →
					</a>
				</div>
			{/if}
		</header>
		{#if course}
			<div
				class="mb-4 flex flex-wrap items-center justify-between gap-2 text-sm font-semibold lg:hidden"
			>
				{#if xp?.account_level}<span>Lv. {xp.account_level.level} · {xp.total_xp} XP</span>{/if}
				{#if today}<span>🔥 {today.current_streak} hari</span>{/if}
				<a href={resolve('/review')}>Review SRS ({due})</a>
			</div>
			{#each path.units as section, m (section.module_id)}
				{@const { completed_activities: completed, total_activities: total } = section.summary}
				{@const done = total > 0 && completed === total}
				<section class="module" aria-label={section.title}>
					<div
						class="banner bg-seigaiha"
						style:--tone={['#993730', '#335d96', '#317261', '#714995'][m % 4]}
					>
						<div class="min-w-0 flex-1">
							<p class="text-xs font-bold tracking-widest uppercase opacity-85">
								Unit {m + 1} · {completed}/{total} latihan
							</p>
							<h2 class="mt-1 text-xl font-bold">{section.title}</h2>
							<Progress
								class="mt-3 h-2 bg-white/25 [&_[data-slot=progress-indicator]]:bg-white"
								aria-label={`Progres latihan ${section.title}`}
								max={Math.max(1, total)}
								value={Math.max(0, Math.min(completed, total))}
							/>
						</div>
						{#if done}<Trophy class="size-8 shrink-0" />{:else}<BookOpen
								class="size-8 shrink-0"
							/>{/if}
					</div>
					<ol class="relative mt-8 pb-10">
						{#each section.activities as node, i (node.id)}
							{@const active = node.id === path.recommended_activity_id}
							{@const locked = node.status === 'locked'}
							{@const done = node.status === 'completed'}
							{@const visual = practiceVisuals[node.type]}
							{@const Icon = locked ? Lock : done ? Check : visual.icon}
							<li class="step">
								{#if i % 4 === 1}
									<div class="art" class:left={offset(i) > 0}>
										<Landscape variant={m + Math.floor(i / 4)} />
									</div>
								{/if}
								{#if i < section.activities.length - 1}
									<svg
										viewBox="0 0 100 100"
										preserveAspectRatio="none"
										class="connector"
										aria-hidden="true"
									>
										<path
											d={`M${50 + offset(i)} 0 C${50 + offset(i)} 50 ${50 + offset(i + 1)} 50 ${50 + offset(i + 1)} 100`}
											fill="none"
											stroke="currentColor"
											vector-effect="non-scaling-stroke"
											stroke-width="5"
											stroke-linecap="round"
											stroke-dasharray="2 11"
										/>
									</svg>
								{/if}
								<button
									id={`practice-${node.id}`}
									class="stop"
									style:left={`${50 + offset(i)}%`}
									onclick={() => open(node)}
									aria-current={active ? 'step' : undefined}
									aria-label={`${labels[node.type]}: ${node.title}, ${locked ? 'terkunci' : done ? 'selesai' : node.skipped ? 'dilewati' : active ? 'direkomendasikan' : 'tersedia'}`}
								>
									{#if active}<span class="hint" class:before={offset(i) > 0}>
											{node.status === 'in_progress' ? 'Lanjutkan' : 'Mulai'}
										</span>{/if}
									<span
										class="disc-shell"
										class:active
										class:pulse={celebrate && active}
										style:--tone={visual.color}
									>
										<span class="disc" class:locked class:done class:skipped={node.skipped}>
											<Icon class="size-7 py-1 sm:size-8" strokeWidth={2.6} />
											{#if node.total_items > 0 && !locked && !done}<small>
													{node.completed_items}/{node.total_items}
												</small>{/if}
										</span>
									</span>
									<span class="label">{node.title}</span>
									<span class="text-xs text-muted-foreground">
										{node.skipped ? 'Dilewati' : labels[node.type]}
									</span>
								</button>
							</li>
						{:else}
							<li class="text-center text-muted-foreground">Latihan belum diterbitkan.</li>
						{/each}
					</ol>
				</section>
			{:else}
				<p>Belum ada latihan yang dipetakan untuk kursus ini.</p>
			{/each}
			{#if path.recommended_activity_id}
				<button
					class="fixed right-5 bottom-6 z-10 rounded-2xl border-2 bg-background p-3 text-primary-ink shadow-md"
					aria-label="Ke langkah yang disarankan"
					onclick={() => center()}
				>
					<ArrowDown />
				</button>
			{:else if path.summary.total_activities}
				<p class="text-center font-semibold text-primary-ink">
					{path.summary.completion_percentage === 100
						? ''
						: 'Lanjutkan kursus untuk membuka latihan, atau ulangi latihan yang sudah tersedia.'}
				</p>
			{/if}
		{:else}
			<p class="my-6">Belum ada kursus yang tersedia.</p>
			<Button href={resolve('/courses')}>Jelajahi kursus</Button>
		{/if}
	</main>
	<aside class="space-y-4 lg:sticky lg:top-(--path-sticky-gap)">
		{#if xp?.account_level}
			<Card.Root size="sm">
				<Card.Content>
					<Level level={xp.account_level} />
				</Card.Content>
			</Card.Root>
		{/if}
		{#if today}
			{@const goalMax = Math.max(1, today.daily_xp_goal)}
			<Card.Root size="sm">
				<Card.Header>
					<h2 class="flex items-center gap-2 font-bold">
						<Flame class="text-orange-600" />
						{today.current_streak} hari berturut-turut
					</h2>
				</Card.Header>
				<Card.Content class="flex flex-col gap-1.5">
					<p>Target hari ini · {today.xp_today}/{today.daily_xp_goal} XP</p>
					<Progress
						class="h-3 [&_[data-slot=progress-indicator]]:bg-orange-500"
						aria-label="Target XP harian"
						max={goalMax}
						value={Math.max(0, Math.min(today.xp_today, goalMax))}
					/>
				</Card.Content>
			</Card.Root>
		{/if}
		<Card.Root size="sm" class="gap-3">
			<Card.Header>
				<h2 class="flex items-center gap-2 font-bold"><Layers class="size-5" /> Review SRS</h2>
			</Card.Header>
			<Card.Content>
				<p>{due} kartu menunggu review</p>
			</Card.Content>
			<Card.Footer>
				<Button href={resolve('/review')} variant="outline">Buka Review</Button>
			</Card.Footer>
		</Card.Root>
		{#if course}
			<Card.Root size="sm" class="gap-2">
				<Card.Header>
					<p class="text-xs font-bold tracking-wide text-muted-foreground uppercase">
						Lanjut kursus
					</p>
				</Card.Header>
				<Card.Content class="flex flex-col items-start gap-2">
					<a class="font-semibold text-primary-ink" href={resolve(`/courses/${course.id}`)}>
						Buka kursus →
					</a>
					<p class="text-muted-foreground">Latihan pendukung boleh dikerjakan nanti.</p>
				</Card.Content>
			</Card.Root>
		{/if}
	</aside>
</div>
<dialog
	aria-labelledby="path-node-title"
	bind:this={dialog}
	class="m-auto w-[min(92vw,24rem)] rounded-3xl border-2 bg-background p-6 text-foreground shadow-xl backdrop:bg-black/45"
>
	{#if selected}
		{@const node = selected}
		<p class="text-sm font-bold text-primary-ink">
			{labels[node.type]}
			· Opsional
		</p>
		<h2 id="path-node-title" class="mt-2 mb-4 text-xl font-bold">{node.title}</h2>
		<div class="grid gap-3 text-sm">
			{#if node.status === 'locked'}
				<p>
					Selesaikan {node.prerequisite.type === 'lesson_completed' ? 'materi' : 'modul'}
					<strong>{node.prerequisite.title}</strong>
					untuk membuka latihan ini.
				</p>
				<Button
					href={resolve(
						`/courses/${path.course_id}/lessons?${prerequisiteQuery(node.prerequisite)}` as Pathname
					)}
				>
					Buka {node.prerequisite.type === 'lesson_completed' ? 'materi' : 'modul'} kursus
				</Button>
			{:else}
				<p>
					{node.completed_items}/{node.total_items} item{#if node.estimated_minutes > 0}
						{` · ${node.estimated_minutes} menit`}{/if}
				</p>
				<Button disabled={busy} onclick={() => launch(node)}>
					{node.status === 'completed'
						? 'Ulangi'
						: node.status === 'in_progress'
							? 'Lanjutkan'
							: 'Mulai latihan'}
				</Button>
				{#if !node.skipped && node.status !== 'completed'}<Button
						disabled={busy}
						variant="outline"
						onclick={() => launch(node, true)}
					>
						Lewati latihan
					</Button>{/if}
			{/if}
			{#if failure}<p role="alert">{failure}</p>{/if}
			<button class="py-2 font-semibold" onclick={() => dialog.close()}>Tutup</button>
		</div>
	{/if}
</dialog>

<style>
	main {
		--path-header-offset: var(--path-header-height);
	}
	main.header-hidden:not(:has(.path-header :focus-visible)) {
		--path-header-offset: 0px;
	}
	.path-header,
	.banner {
		position: sticky;
		transition: top 220ms ease-out;
	}
	.path-header {
		display: flow-root;
		top: calc(var(--path-header-offset) - var(--path-header-height));
		/* Keep the sticky gutter opaque without adding space to the initial layout. */
		padding-top: var(--path-sticky-gap);
		margin-top: calc(-1 * var(--path-sticky-gap));
		z-index: 20;
	}
	.banner {
		top: calc(var(--path-header-offset) + var(--path-sticky-gap));
		z-index: 10;
		display: flex;
		align-items: center;
		justify-content: space-between;
		gap: 1rem;
		background-color: var(--tone);
		color: white;
		padding: 1.25rem;
		margin-right: 4px;
		border-radius: 1.25rem;
		box-shadow: 4px 4px 0 color-mix(in srgb, var(--tone), black 30%);
		background-size: 40px 20px;
	}
	.banner::before {
		content: '';
		position: absolute;
		inset: auto 0 100%;
		height: var(--path-sticky-gap);
		background: var(--app-background);
	}
	.module {
		content-visibility: auto;
		contain-intrinsic-size: auto 660px;
	}
	.step {
		height: 172px;
		position: relative;
	}
	.connector {
		position: absolute;
		top: 52px;
		width: 100%;
		height: 100%;
		color: var(--border);
		pointer-events: none;
	}
	.stop {
		position: absolute;
		top: 12px;
		transform: translateX(-50%);
		display: flex;
		align-items: center;
		flex-direction: column;
		width: min(55%, 13rem);
		cursor: pointer;
		border-radius: 1rem;
	}
	.disc-shell {
		position: relative;
		isolation: isolate;
		display: block;
		border-radius: 50%;
		transition: translate 0.15s;
	}
	.disc {
		width: 78px;
		height: 74px;
		border-radius: 50%;
		display: grid;
		place-content: center;
		justify-items: center;
		background: var(--tone);
		color: white;
		box-shadow:
			inset 0 4px 0 #ffffff38,
			0 7px color-mix(in srgb, var(--tone), black 28%);
	}
	.stop:hover .disc-shell {
		translate: 0 -3px;
	}
	.stop:focus-visible {
		outline: 3px solid var(--primary-ink);
		outline-offset: 5px;
	}
	.stop:active .disc-shell {
		translate: 0 4px;
	}
	.locked {
		background: var(--muted);
		color: var(--muted-foreground);
		box-shadow: 0 6px var(--border);
	}
	.done {
		background: #247b60;
		box-shadow: 0 6px #185441;
	}
	.skipped {
		opacity: 0.7;
	}
	.disc-shell.active::before {
		content: '';
		position: absolute;
		inset: 0;
		z-index: -1;
		border-radius: inherit;
		background: var(--tone);
		pointer-events: none;
		transform: scale(1.14);
		opacity: 0.32;
	}
	.label,
	.stop > span:last-child {
		background: var(--background);
		padding: 0 0.4rem;
		border-radius: 0.5rem;
	}
	.label {
		font-size: 0.9rem;
		font-weight: 700;
		margin-top: 17px;
		line-height: 1.15rem;
		display: -webkit-box;
		line-clamp: 2;
		-webkit-line-clamp: 2;
		-webkit-box-orient: vertical;
		overflow: hidden;
		overflow-wrap: anywhere;
	}
	.hint {
		position: absolute;
		top: 20px;
		left: calc(50% + 55px);
		padding: 0.4rem 0.7rem;
		background: var(--background);
		border-radius: 0.7rem;
		border: 2px solid var(--border);
		font-weight: 700;
		font-size: 0.8rem;
		color: var(--primary-ink);
	}
	.art {
		position: absolute;
		width: 28%;
		right: 6%;
		top: 14px;
		max-width: 160px;
	}
	.art.left {
		left: 6%;
	}
	.hint.before {
		left: auto;
		right: calc(50% + 55px);
	}
	@media (max-width: 540px) {
		.step {
			height: 176px;
		}
		.disc {
			width: 68px;
			height: 65px;
		}
		.label {
			font-size: 0.8rem;
		}
		.hint,
		.hint.before {
			left: auto;
			right: auto;
			top: -37px;
			padding: 0.15rem 0.65rem;
		}
		.art {
			right: 0;
		}
		.art.left {
			left: 0;
		}
	}
	@media (prefers-reduced-motion: no-preference) {
		.disc-shell.pulse::before {
			animation: path-ripple 1s cubic-bezier(0, 0, 0.2, 1) infinite;
		}
		@keyframes path-ripple {
			from {
				transform: scale(1.08);
				opacity: 0.42;
			}
			75%,
			100% {
				transform: scale(1.38);
				opacity: 0;
			}
		}
	}
	@media (prefers-reduced-motion: reduce) {
		.path-header,
		.banner,
		.disc-shell {
			transition: none;
		}
	}
</style>
