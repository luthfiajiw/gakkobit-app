<script lang="ts">
	import { resolve } from '$app/paths';
	import logo from '$lib/assets/images/gakkobit-full-logo.webp';
	import type { PageProps } from './$types';

	let { data }: PageProps = $props();
	let profile = $derived(data.profile);
</script>

<svelte:head>
	<title>{profile.display_name} · Gakkobit</title>
	<meta name="robots" content="noindex" />
</svelte:head>

<main class="mx-auto max-w-xl space-y-5 p-5 pt-12 sm:pt-20">
	<a href={resolve('/')}><img src={logo} alt="Gakkobit" class="w-36" /></a>
	<div class="space-y-4 rounded-2xl border bg-card p-6">
		<div class="flex items-center gap-4">
			{#if profile.avatar_url}<img
					class="size-14 rounded-full object-cover"
					alt=""
					src={profile.avatar_url}
					referrerpolicy="no-referrer"
				/>{/if}
			<div class="min-w-0">
				<h1 class="text-xl font-bold break-words">{profile.display_name}</h1>
				<p class="text-sm text-muted-foreground">@{profile.username}</p>
			</div>
		</div>
		{#if profile.total_xp !== null || profile.streak !== null}
			<div class="flex flex-wrap gap-3 text-sm">
				{#if profile.total_xp !== null}<p class="rounded-lg bg-muted px-3 py-2">
						{profile.total_xp.toLocaleString('id-ID')} Total XP
					</p>{/if}
				{#if profile.total_xp !== null && profile.account_level}<p
						class="rounded-lg bg-muted px-3 py-2"
					>
						Level {profile.account_level.level}
					</p>{/if}
				{#if profile.streak !== null}<p class="rounded-lg bg-muted px-3 py-2">
						Rekor streak {profile.streak} hari
					</p>{/if}
			</div>
		{/if}
		{#if profile.featured_badges.length}
			<section>
				<h2 class="mb-2 font-semibold">Pencapaian unggulan</h2>
				<ul class="flex flex-wrap gap-2">
					{#each profile.featured_badges as badge (badge)}
						<li class="rounded-full border px-3 py-1 text-sm capitalize">
							{badge.replaceAll('_', ' ')}
						</li>
					{/each}
				</ul>
			</section>
		{/if}
	</div>
</main>
