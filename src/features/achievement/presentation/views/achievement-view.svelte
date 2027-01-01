<script lang="ts">
	import { untrack } from 'svelte';
	import { LockKeyhole, Star } from '@lucide/svelte';
	import award from '$lib/assets/images/achievement-award.svg';
	import IllustratedPageHeader from '$lib/components/illustrated-page-header.svelte';
	import AchievementArt from '../components/achievement-art.svelte';
	import AchievementShare from '../components/achievement-share.svelte';
	import { Button } from '$lib/components/ui/button';
	import { Progress } from '$lib/components/ui/progress';
	import { updateAchievementShowcaseUseCase } from '$dependencies/achievement.dependency';
	import type { Achievement } from '../../domain/entities/achievement.entity';

	let { items }: { items: Achievement[] | null } = $props();
	let featured = $state(untrack(() => items?.filter((item) => item.is_featured).map((item) => item.code) ?? []));
	let filter = $state('semua');
	let busy = $state(false);
	let message = $state('');
	const names = ['Bronze', 'Silver', 'Gold', 'Diamond'];
	const showcaseSlots = [0, 1, 2];
	const categories = ['semua', 'belajar', 'konsistensi', 'liga', 'jlpt'];
	const date = new Intl.DateTimeFormat('id-ID', { dateStyle: 'medium' });

	async function toggle(code: string) {
		busy = true;
		message = '';
		try {
			const next = featured.includes(code) ? featured.filter((item) => item !== code) : [...featured, code];
			featured = await updateAchievementShowcaseUseCase.exec(next);
		} catch (cause) {
			message = cause instanceof Error ? cause.message : 'Pilihan badge gagal disimpan.';
		} finally {
			busy = false;
		}
	}
</script>

<svelte:head><title>Pencapaian · Gakkobit</title></svelte:head>

<div class="mx-auto flex flex-col gap-6 p-4 pb-6 sm:p-6 sm:pb-8">
	<IllustratedPageHeader title="Pencapaian" image={award}>
		{#snippet description()}
			{#if items}
				<strong class="font-bold text-primary-ink">
					{items.reduce((total, item) => total + item.awards.length, 0)}
				</strong>
				penghargaan diraih
			{/if}
		{/snippet}
		{#snippet aside()}
			{#if items}
				<div
					class="flex items-center justify-between gap-2 border-t border-amber-900/15 pt-4 @2xl:gap-5 @2xl:border-0 @2xl:pt-0 dark:border-amber-100/15"
				>
					<div class="@2xl:text-right">
						<h2 class="text-sm font-bold @2xl:text-base">Unggulan profil</h2>
						<p class="mt-0.5 text-xs text-muted-foreground @2xl:text-sm" aria-live="polite">
							{featured.length} dari {showcaseSlots.length} dipilih
						</p>
					</div>
					<div class="flex gap-1.5 @3xl:gap-3">
						{#each showcaseSlots as slot (slot)}
							{@const badge = featured[slot] && items.find((item) => item.code === featured[slot])}
							{#if badge}
								<div
									class="grid size-10 place-items-center rounded-full border border-amber-300 bg-card shadow-sm @2xl:size-12 @3xl:size-16 dark:border-amber-700"
									role="img"
									aria-label={badge.name}
									title={badge.name}
								>
									<AchievementArt
										code={badge.code}
										icon={badge.icon}
										class="size-8 object-contain @2xl:size-10 @3xl:size-12"
									/>
								</div>
							{:else}
								<div
									class="grid size-10 place-items-center rounded-full border-2 border-dashed border-amber-700/30 bg-amber-50/60 @2xl:size-12 @3xl:size-16 dark:border-amber-300/30 dark:bg-amber-950/30"
									aria-hidden="true"
								>
									<Star class="size-4 text-amber-700/45 @2xl:size-6 dark:text-amber-300/45" />
								</div>
							{/if}
						{/each}
					</div>
				</div>
			{/if}
		{/snippet}
	</IllustratedPageHeader>
	{#if !items}
		<p>Pencapaian belum dapat dimuat.</p>
	{:else}
		<div class="flex flex-wrap gap-2">
			{#each categories as category (category)}
				<Button size="sm" class="capitalize" variant={filter === category ? 'default' : 'outline'} aria-pressed={filter === category} onclick={() => (filter = category)}>{category}</Button>
			{/each}
		</div>
		<p aria-live="polite" class="text-sm">{message}</p>
		<div class="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
			{#each items.filter((item) => filter === 'semua' || item.category === filter) as item (item.code)}
				{@const latest = item.awards.at(-1)}
				{@const tier = latest && item.targets.length > 1 ? names[latest.tier - 1] : undefined}
				{@const target = item.targets[item.awards.length]}
				<article class="flex min-w-0 flex-col gap-3 rounded-xl border bg-card p-5">
					<div class="flex items-start gap-3">
						<div class="relative size-16 shrink-0 sm:size-18">
							<AchievementArt
								code={item.code}
								icon={item.icon}
								class={latest ? 'size-full object-contain' : 'size-full object-contain saturate-50'}
							/>
							{#if !latest}
								<span
									class="absolute right-0 bottom-0 grid size-6 place-items-center rounded-full border bg-card text-muted-foreground shadow-sm"
								>
									<LockKeyhole class="size-3.5" aria-hidden="true" />
									<span class="sr-only">Belum diraih</span>
								</span>
							{/if}
						</div>
						<div class="min-w-0 wrap-anywhere">
							<h2 class="font-semibold">{item.name}</h2>
							<p class="text-sm text-muted-foreground">{item.description}</p>
						</div>
					</div>
					{#if latest}
						<p class="text-sm">{tier ? tier + ' · ' : ''}{date.format(new Date(latest.earned_at))}</p>
					{/if}
					{#if item.available && target}
						<div class="space-y-1 text-sm">
							<Progress
								class="h-2"
								aria-label={'Progres ' + item.name}
								max={target}
								value={Math.max(0, Math.min(target, item.current_value))}
							/>
							<p class="text-muted-foreground">{item.current_value} / {target}</p>
						</div>
					{:else if !item.available}
						<p class="text-sm text-muted-foreground">Belum bisa diperoleh.</p>
					{/if}
					{#if latest}
						<div class="mt-auto flex flex-wrap gap-2">
							<Button
								variant="outline"
								size="sm"
								disabled={busy || (!featured.includes(item.code) && featured.length >= showcaseSlots.length)}
								onclick={() => toggle(item.code)}
							>
								<Star class="size-4" /> {featured.includes(item.code) ? 'Lepas unggulan' : 'Jadikan unggulan'}
							</Button>
							<AchievementShare {item} {tier} />
						</div>
					{/if}
				</article>
			{/each}
		</div>
	{/if}
</div>
