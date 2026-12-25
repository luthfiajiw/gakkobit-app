<script lang="ts">
	import { onMount } from 'svelte';
	import { resolve } from '$app/paths';
	import { Button } from '$lib/components/ui/button';
	import {
		acknowledgeAchievementsUseCase,
		getUnseenAchievementsUseCase
	} from '$dependencies/achievement.dependency';
	import type { Achievement } from '../../domain/entities/achievement.entity';

	let upcoming = $state<Achievement[]>([]);
	let saving = $state(false);
	let failed = $state(false);

	onMount(() => {
		let active = true;
		getUnseenAchievementsUseCase.exec().then((items) => {
			if (active) upcoming = items;
		}).catch(() => {});
		return () => { active = false; };
	});

	async function dismiss() {
		saving = true;
		failed = false;
		try {
			await acknowledgeAchievementsUseCase.exec(upcoming.flatMap((item) =>
				item.awards.filter((award) => !award.seen).map(({ code, tier }) => ({ code, tier }))));
			upcoming = [];
		} catch {
			failed = true;
		} finally {
			saving = false;
		}
	}
</script>

{#if upcoming.length}
	<section aria-live="polite" class="mx-4 mt-4 space-y-2 rounded-xl border bg-card p-4 sm:mx-6">
		<h2 class="font-semibold">Pencapaian baru</h2>
		<p class="text-sm text-muted-foreground">{upcoming.slice(0, 3).map((item) => item.name).join(' · ')}{upcoming.length > 3 ? ' dan ' + (upcoming.length - 3) + ' lainnya' : ''}</p>
		{#if failed}<p class="text-sm">Status belum tersimpan. Coba lagi.</p>{/if}
		<div class="flex flex-wrap gap-2">
			<Button size="sm" href={resolve('/achievements')}>Lihat pencapaian</Button>
			<Button size="sm" variant="ghost" disabled={saving} onclick={dismiss}>Tandai sudah dilihat</Button>
		</div>
	</section>
{/if}
