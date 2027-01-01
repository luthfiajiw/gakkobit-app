<script lang="ts">
	import { resolve } from '$app/paths';
	import { Flame, Sparkles, Trophy, Zap } from '@lucide/svelte';
	import AchievementArt from '$features/achievement/presentation/components/achievement-art.svelte';
	import * as Avatar from '$lib/components/ui/avatar';
	import logo from '$lib/assets/images/gakkobit-wordmark.webp';
	import panorama from '$lib/assets/images/landing-fuji.svg';
	import type { PageProps } from './$types';

	let { data }: PageProps = $props();
	const profile = $derived(data.profile);
	const hasStats = $derived(profile.total_xp !== null || profile.streak !== null);

	function badgeName(code: string) {
		return code.replaceAll('_', ' ').replace(/\b(xp|jlpt|[a-z])/g, (word) => word.toUpperCase());
	}
</script>

<svelte:head>
	<title>{profile.display_name} · Gakkobit</title>
	<meta name="robots" content="noindex" />
</svelte:head>

<main class="landing min-h-svh bg-background px-4 py-7 text-foreground sm:py-12">
	<a href={resolve('/')} class="mx-auto mb-6 block w-32 sm:mb-8 sm:w-36" aria-label="Gakkobit, beranda">
		<img src={logo} alt="Gakkobit" class="w-full" />
	</a>

	<article
		class="mx-auto max-w-2xl overflow-hidden rounded-3xl border border-foreground/15 bg-white shadow-[0_6px_0_#21385014,0_18px_45px_#593a2010]"
	>
		<header class="text-center">
			<div class="overflow-hidden bg-linear-to-b from-(--landing-sky) via-[#e6f6f7] to-[#fff3ce] pt-4">
				<img
					src={panorama}
					width="1600"
					height="460"
					alt=""
					class="relative left-1/2 w-full max-w-none min-w-[28rem] -translate-x-1/2"
				/>
			</div>
			<Avatar.Root
				class="mx-auto -mt-10 size-21 overflow-hidden border-4 border-white bg-white shadow-md sm:-mt-12 sm:size-26 md:size-26"
			>
				{#if profile.avatar_url}
					<Avatar.Image src={profile.avatar_url} alt="" referrerpolicy="no-referrer" />
				{/if}
				<Avatar.Fallback class="bg-primary text-3xl font-extrabold text-white sm:text-4xl">
					{profile.display_name.trim().charAt(0).toUpperCase()}
				</Avatar.Fallback>
			</Avatar.Root>
			<div class="px-5 pt-3 pb-6 wrap-anywhere">
				<h1 class="text-2xl font-extrabold tracking-tight sm:text-3xl">{profile.display_name}</h1>
				<p class="mt-1 text-sm font-medium text-muted-foreground">@{profile.username}</p>
			</div>
		</header>

		{#if hasStats}
			<dl
				class="mx-4 mb-6 flex flex-wrap justify-center gap-y-4 rounded-2xl border border-foreground/10 bg-background px-2 py-4 sm:mx-8"
			>
				{#if profile.total_xp !== null}
					<div class="stat">
						<dt>
							<Zap class="size-4 fill-amber-300 text-amber-700" aria-hidden="true" />
							Total XP
						</dt>
						<dd>{profile.total_xp.toLocaleString('id-ID')}</dd>
					</div>
					{#if profile.account_level}
						<div class="stat">
							<dt>
								<Sparkles class="size-4 text-violet-600" aria-hidden="true" />
								Level
							</dt>
							<dd>{profile.account_level.level}</dd>
						</div>
					{/if}
				{/if}
				{#if profile.streak !== null}
					<div class="stat">
						<dt>
							<Flame class="size-4 fill-orange-300 text-orange-700" aria-hidden="true" />
							Rekor streak
						</dt>
						<dd>{profile.streak} hari</dd>
					</div>
				{/if}
			</dl>
		{/if}

		{#if profile.featured_badges.length}
			<section class="mx-4 border-t border-dashed border-foreground/20 py-6 sm:mx-8 sm:pb-8">
				<h2 class="mb-4 flex items-center justify-center gap-2 text-lg font-bold tracking-tight">
					<Trophy class="size-5 text-primary" aria-hidden="true" />
					Pencapaian unggulan
				</h2>
				<ul class="flex flex-wrap justify-center gap-3">
					{#each profile.featured_badges as badge (badge)}
						<li
							class="flex min-w-0 flex-1 flex-col items-center justify-center gap-2 rounded-2xl border border-amber-200/80 bg-linear-to-b from-amber-50 to-orange-50/50 px-1 py-4 text-center text-xs font-bold wrap-anywhere only:flex-row only:gap-4 only:text-base sm:px-3 sm:text-sm"
						>
							<AchievementArt code={badge} class="size-14 shrink-0 object-contain sm:size-20" />
							{badgeName(badge)}
						</li>
					{/each}
				</ul>
			</section>
		{/if}
	</article>
</main>

<style>
	.stat {
		flex: 1 1 0;
		text-align: center;
		padding-inline: 0.25rem;
	}
	.stat + .stat {
		border-left: 1px solid var(--border);
	}
	dt {
		display: flex;
		align-items: center;
		justify-content: center;
		gap: 0.375rem;
		font-size: 0.875rem;
		font-weight: 600;
		color: var(--muted-foreground);
	}
	dd {
		margin-top: 0.25rem;
		font-size: 1.25rem;
		font-weight: 800;
		font-variant-numeric: tabular-nums;
	}
	@media (max-width: 30rem) {
		dt {
			flex-direction: column;
			font-size: 0.75rem;
		}
		dd {
			font-size: 1rem;
		}
	}
</style>
