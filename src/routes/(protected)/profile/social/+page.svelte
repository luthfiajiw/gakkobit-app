<script lang="ts">
	import { resolve } from '$app/paths';
	import { untrack } from 'svelte';
	import { Button } from '$lib/components/ui/button';
	import { socialRepository } from '$features/user/data/repositories/user-social.repository.impl';
	import type { PageProps } from './$types';

	let { data }: PageProps = $props();
	let username = $state(untrack(() => data.settings?.username ?? ''));
	let open = $state(untrack(() => data.settings?.is_public ?? false));
	let xp = $state(untrack(() => data.settings?.show_xp ?? false));
	let streak = $state(untrack(() => data.settings?.show_streak ?? false));
	let badges = $state(untrack(() => data.settings?.show_badges ?? false));
	let saved = $state(untrack(() => data.settings));
	let busy = $state(false);
	let message = $state('');

	async function submit(event: SubmitEvent) {
		event.preventDefault();
		busy = true;
		message = '';
		try {
			saved = await socialRepository.save({
				username: username.trim() || null, is_public: open,
				show_xp: xp, show_streak: streak, show_badges: badges
			});
			username = saved.username ?? '';
			message = 'Pengaturan profil disimpan.';
		} catch (cause) {
			message = cause instanceof Error ? cause.message : 'Pengaturan gagal disimpan.';
		} finally {
			busy = false;
		}
	}
</script>

<svelte:head><title>Privasi profil · Gakkobit</title></svelte:head>

<div class="mx-auto max-w-xl space-y-4 p-4 sm:p-8">
	<a class="text-sm underline" href={resolve('/profile')}>Kembali ke profil</a>
	<h1 class="text-2xl font-bold">Privasi profil</h1>
	{#if data.settings}
		<form class="space-y-4 rounded-xl border bg-card p-5" onsubmit={submit}>
			<div class="space-y-1">
				<label for="username" class="block font-medium">Username</label>
				<input class="w-full rounded-md border bg-background p-2" id="username" bind:value={username} pattern={'[a-zA-Z0-9_]{3,30}'} required={open} />
				<p class="text-sm text-muted-foreground">3–30 huruf Latin, angka, atau garis bawah.</p>
			</div>
			<label class="flex items-center gap-2"><input type="checkbox" bind:checked={open} /> Aktifkan profil publik</label>
			<fieldset disabled={!open} class="space-y-3 border-t pt-3 text-sm disabled:opacity-60">
				<legend class="sr-only">Detail yang tampil di profil publik</legend>
				<label class="flex items-center gap-2"><input type="checkbox" bind:checked={xp} /> Tampilkan Total XP</label>
				<label class="flex items-center gap-2"><input type="checkbox" bind:checked={streak} /> Tampilkan rekor streak</label>
				<label class="flex items-center gap-2"><input type="checkbox" bind:checked={badges} /> Tampilkan badge unggulan</label>
			</fieldset>
			<Button type="submit" disabled={busy}>Simpan</Button>
			{#if saved?.is_public && saved.username}
				<Button variant="outline" href={resolve('/u/[username]', { username: saved.username })}>Lihat profil publik</Button>
			{/if}
			<p class="text-sm" aria-live="polite">{message}</p>
		</form>
	{:else}
		<p>Pengaturan profil belum tersedia.</p>
	{/if}
</div>
