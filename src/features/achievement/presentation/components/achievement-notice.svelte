<script lang="ts">
	import { onMount } from 'svelte';
	import { resolve } from '$app/paths';
	import { ArrowRight, Check } from '@lucide/svelte';
	import AchievementArt from './achievement-art.svelte';
	import { Button } from '$lib/components/ui/button';
	import * as Card from '$lib/components/ui/card';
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
	<section aria-live="polite" class="@container min-w-0">
		<Card.Root
			class="relative bg-linear-to-r from-amber-100/80 via-amber-50/50 to-card py-0 dark:from-amber-950/60 dark:via-card"
		>
			<div
				aria-hidden="true"
				class="pointer-events-none absolute inset-0 mask-r-from-0% mask-r-to-50% bg-seigaiha bg-size-[36px_18px]"
			></div>
			<div
				class="relative grid grid-cols-1 items-center gap-3 p-4 @md:gap-x-5 @md:px-6 @3xl:grid-cols-[minmax(0,1fr)_auto]"
			>
				<div class="flex items-center gap-3 @md:gap-5">
					{#if upcoming.length === 1}
						<AchievementArt
							code={upcoming[0].code}
							icon={upcoming[0].icon}
							class="size-20 shrink-0 object-contain @md:size-24"
						/>
					{/if}
					<div class="min-w-0 space-y-1 wrap-anywhere">
						<h2 class="text-xs font-bold tracking-wider text-primary-ink uppercase">
							Pencapaian baru
						</h2>
						{#if upcoming.length === 1}
							<p class="text-lg leading-tight font-extrabold tracking-tight @md:text-2xl">
								{upcoming[0].name}
							</p>
							{#if upcoming[0].description}
								<p class="text-sm text-muted-foreground">{upcoming[0].description}</p>
							{/if}
						{:else}
							<ul class="flex flex-col gap-2 pt-1 @md:flex-row @md:flex-wrap @md:items-center">
								{#each upcoming.slice(0, 3) as item (item.code)}
									<li class="flex items-center gap-2 font-bold">
										<AchievementArt
											code={item.code}
											icon={item.icon}
											class="size-11 shrink-0 object-contain"
										/>
										{item.name}
									</li>
								{/each}
								{#if upcoming.length > 3}
									<li class="text-sm font-medium text-muted-foreground">
										dan {upcoming.length - 3} lainnya
									</li>
								{/if}
							</ul>
						{/if}
					</div>
				</div>
				<div class="flex flex-col gap-2 @md:flex-row @3xl:flex-col @5xl:flex-row">
					<Button href={resolve('/achievements')}>
						Lihat pencapaian <ArrowRight aria-hidden="true" />
					</Button>
					<Button variant="ghost" disabled={saving} isLoading={saving} onclick={dismiss}>
						{#if !saving}<Check aria-hidden="true" />{/if}
						Tandai sudah dilihat
					</Button>
				</div>
				{#if failed}
					<p role="alert" class="col-span-full text-sm font-medium text-destructive">
						Status belum tersimpan. Coba lagi.
					</p>
				{/if}
			</div>
		</Card.Root>
	</section>
{/if}
