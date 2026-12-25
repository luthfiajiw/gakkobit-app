<script lang="ts">
	import { untrack } from 'svelte';
	import { Award, Share2, Star } from '@lucide/svelte';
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

	async function share(item: Achievement) {
		const title = item.name + (item.targets.length > 1 ? ' · ' + names[item.awards.length - 1] : '');
		const text = 'Saya meraih ' + title + ' di Gakkobit. ' + item.description + '.';
		try {
			if (navigator.share) await navigator.share({ title, text });
			else {
				await navigator.clipboard.writeText(text);
				message = 'Teks pencapaian disalin.';
			}
		} catch (cause) {
			if (!(cause instanceof DOMException && cause.name === 'AbortError')) message = 'Pencapaian gagal dibagikan.';
		}
	}
</script>

<svelte:head><title>Pencapaian · Gakkobit</title></svelte:head>

<div class="mx-auto max-w-6xl space-y-5 p-4 sm:p-8">
	<header class="rounded-2xl border bg-card p-6">
		<h1 class="flex items-center gap-2 text-2xl font-bold"><Award class="size-6 text-amber-600" /> Pencapaian</h1>
		{#if items}<p class="mt-2 text-sm text-muted-foreground">{items.reduce((total, item) => total + item.awards.length, 0)} penghargaan diraih</p>{/if}
	</header>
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
				{@const target = item.targets[item.awards.length]}
				<article class="flex min-w-0 flex-col gap-3 rounded-xl border bg-card p-5">
					<div class="flex items-start gap-3">
						<span aria-hidden="true" class="flex size-12 shrink-0 items-center justify-center rounded-xl bg-muted text-2xl" class:grayscale={!latest}>{item.icon}</span>
						<div><h2 class="font-semibold">{item.name}</h2><p class="text-sm text-muted-foreground">{item.description}</p></div>
					</div>
					{#if latest}
						<p class="text-sm">{item.targets.length > 1 ? names[latest.tier - 1] + ' · ' : ''}{date.format(new Date(latest.earned_at))}</p>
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
							<Button variant="outline" size="sm" disabled={busy || (!featured.includes(item.code) && featured.length >= 3)} onclick={() => toggle(item.code)}><Star class="size-4" /> {featured.includes(item.code) ? 'Lepas unggulan' : 'Jadikan unggulan'}</Button>
							<Button variant="ghost" size="sm" onclick={() => share(item)}><Share2 class="size-4" /> Bagikan</Button>
						</div>
					{/if}
				</article>
			{/each}
		</div>
	{/if}
</div>
