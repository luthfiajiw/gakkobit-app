<script lang="ts">
	import { onMount, untrack } from 'svelte';
	import { ChevronUp, ChevronDown } from '@lucide/svelte';
	import podium from '$lib/assets/images/league-podium.svg';
	import IllustratedPageHeader from '$lib/components/illustrated-page-header.svelte';
	import { Button } from '$lib/components/ui/button';
	import {
		getCurrentLeagueBoardUseCase,
		setLeagueParticipationUseCase
	} from '$dependencies/league.dependency';
	import type { LeagueBoard, LeagueResult } from '../../domain/entities/league.entity';

	let { initial, tiers, history }: { initial: LeagueBoard | null; tiers: string[]; history: LeagueResult[] } = $props();
	let board = $state(untrack(() => initial));
	let busy = $state(false);
	let message = $state('');
	let time = $state(untrack(() => Date.parse(initial?.server_time ?? '')));
	let serverOffset = 0;
	let self = $derived(board?.entries.find((entry) => entry.is_current_user));
	let latest = $derived(history[0]);
	let seconds = $derived(Math.max(0, Math.floor((Date.parse(board?.ends_at ?? '') - time) / 1000)));
	const zoneLabels = { promotion: 'Zona promosi', stay: 'Bertahan', demotion: 'Zona degradasi' };
	const number = new Intl.NumberFormat('id-ID');
	const date = new Intl.DateTimeFormat('id-ID', { day: 'numeric', month: 'short', timeZone: 'Asia/Jakarta' });

	function update(value: LeagueBoard) {
		board = value;
		time = Date.parse(value.server_time);
		serverOffset = time - Date.now();
	}

	async function refresh() {
		if (busy || document.hidden) return;
		try {
			const next = await getCurrentLeagueBoardUseCase.exec();
			if (!busy) update(next);
		} catch {
			// Keep the last successfully loaded leaderboard.
		}
	}

	onMount(() => {
		if (board) update(board);
		const clock = setInterval(() => (time = Date.now() + serverOffset), 1000);
		const poll = setInterval(refresh, 60000);
		document.addEventListener('visibilitychange', refresh);
		return () => {
			clearInterval(clock);
			clearInterval(poll);
			document.removeEventListener('visibilitychange', refresh);
		};
	});

	async function participate(enabled: boolean) {
		busy = true;
		message = '';
		try {
			update(await setLeagueParticipationUseCase.exec(enabled));
			message = enabled ? 'Kamu akan masuk grup setelah memperoleh XP liga.' : 'Partisipasi liga dinonaktifkan.';
		} catch (cause) {
			message = cause instanceof Error ? cause.message : 'Pengaturan liga gagal disimpan.';
		} finally {
			busy = false;
		}
	}

	async function shareResult(result: LeagueResult) {
		const text = 'Liga Gakkobit · ' + result.tier + ' → ' + result.next_tier +
			' · Peringkat ' + result.rank + '/' + result.size + ' · ' + number.format(result.xp) + ' XP';
		try {
			if (navigator.share) await navigator.share({ text });
			else { await navigator.clipboard.writeText(text); message = 'Hasil liga disalin.'; }
		} catch (cause) {
			if (!(cause instanceof DOMException && cause.name === 'AbortError')) message = 'Hasil liga gagal dibagikan.';
		}
	}
</script>

<svelte:head><title>Liga belajar · Gakkobit</title></svelte:head>

<div class="mx-auto max-w-4xl space-y-6 p-4 sm:p-8">
	<IllustratedPageHeader title="Liga belajar" image={podium}>
		{#snippet description()}
			Kompetisi mingguan berakhir setiap Senin pukul 04.00 WIB.
		{/snippet}
		{#snippet aside()}
			{#if board?.enabled}
				<Button variant="outline" disabled={busy} onclick={() => participate(false)}>
					Berhenti ikut
				</Button>
			{/if}
		{/snippet}
	</IllustratedPageHeader>
	<p aria-live="polite" class="text-sm">{message}</p>
	{#if latest && latest.next_tier !== latest.tier}
		<div class="flex flex-wrap items-center justify-between gap-2 rounded-xl border bg-card p-4">
			<p class="text-sm">Hasil minggu lalu · {latest.tier} → <strong>{latest.next_tier}</strong></p>
			<Button variant="outline" size="sm" onclick={() => shareResult(latest)}>Bagikan hasil</Button>
		</div>
	{/if}
	{#if !board}
		<p>Data liga belum tersedia.</p>
		<Button variant="outline" onclick={refresh}>Muat ulang</Button>
	{:else if !board.enabled}
		<section class="space-y-3 rounded-2xl border bg-card p-6">
			<h2 class="text-lg font-semibold">Ikut kompetisi mingguan</h2>
			<p class="text-sm text-muted-foreground">Anggota satu grup dapat melihat nama tampilan, username, avatar, dan XP ligamu. Kamu dapat keluar kapan saja.</p>
			<Button disabled={busy} onclick={() => participate(true)}>Ikut liga</Button>
		</section>
	{:else}
		<section class="overflow-hidden rounded-2xl border bg-card">
			<div class="flex flex-wrap justify-between gap-3 p-5">
				<div><h2 class="text-xl font-semibold">{board.tier}</h2><p class="text-sm text-muted-foreground">{Math.floor(seconds / 86400)} hari {Math.floor(seconds / 3600) % 24} jam {Math.floor(seconds / 60) % 60} menit tersisa</p></div>
				{#if self}<p class="self-center font-semibold">#{self.rank} · {number.format(self.xp)} XP</p>{/if}
			</div>
			{#if board.entries.length === 0}
				<p class="border-t p-5 text-sm text-muted-foreground">Belajar untuk memperoleh XP liga dan masuk ke grup minggu ini. Jika kamu keluar dari grup minggu ini, kamu bisa kembali pada periode berikutnya.</p>
			{:else}
				{#if seconds > 0 && seconds <= 21600}
					<p class="border-t px-5 py-2 text-sm text-muted-foreground">Minggu ini berakhir dalam kurang dari enam jam.</p>
				{/if}
				<ol class="divide-y border-t">
					{#each board.entries as member (member.rank)}
						<li class="grid grid-cols-[2.3rem_1fr_auto] items-center gap-2 px-4 py-3 sm:gap-4" class:bg-muted={member.is_current_user}>
							<span class="font-semibold tabular-nums">{member.rank}</span>
							<div class="min-w-0">
								<div class="flex items-center gap-2">
									{#if member.avatar_url}<img class="size-8 rounded-full object-cover" src={member.avatar_url} alt="" referrerpolicy="no-referrer" />{/if}
									<span class="truncate font-medium">{member.display_name}{member.is_current_user ? ' (kamu)' : ''}</span>
								</div>
								<span class="flex items-center gap-1 text-xs text-muted-foreground">
									{#if member.zone === 'promotion'}<ChevronUp class="size-4 text-emerald-600" />{:else if member.zone === 'demotion'}<ChevronDown class="size-4 text-red-600" />{/if}
									{zoneLabels[member.zone]}
								</span>
							</div>
							<span class="whitespace-nowrap text-sm tabular-nums">{number.format(member.xp)} XP</span>
						</li>
					{/each}
				</ol>
			{/if}
		</section>
	{/if}
	{#if tiers.length}
		<details class="rounded-xl border bg-card p-4">
			<summary class="cursor-pointer font-medium">Tingkatan dan aturan liga</summary>
			<p class="my-3 text-sm">{tiers.join(' → ')}</p>
			<p class="text-sm text-muted-foreground">Grup berisi maksimal 30 peserta. Dalam grup penuh, 10 peserta teratas naik dan 5 terbawah turun. Grup dengan 5–9 peserta mempromosikan posisi pertama. Grup dengan 10–29 peserta mempromosikan sepertiga dan menurunkan seperenam peserta, dibulatkan ke bawah.</p>
		</details>
	{/if}
	{#if history.length}
		<section class="rounded-xl border bg-card p-5">
			<h2 class="mb-3 text-lg font-semibold">Riwayat liga</h2>
			<ul class="divide-y">
				{#each history as result (result.starts_at)}
					<li class="flex flex-wrap justify-between gap-2 py-3 text-sm">
						<span>{date.format(new Date(result.starts_at))} · {result.tier} → {result.next_tier}</span>
						<span>#{result.rank}/{result.size} · {number.format(result.xp)} XP</span>
					</li>
				{/each}
			</ul>
		</section>
	{/if}
</div>
