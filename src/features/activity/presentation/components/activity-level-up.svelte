<script lang="ts">
	import { v4Request } from '$lib/api/v4-request';
	import type { ActivityXpSummary } from '../../domain/entities/activity.entity';
	let { user, paused }: { user: string; paused: boolean } = $props();
	let dialog: HTMLDialogElement;
	let change = $state<{ from: number; to: number }>();
	$effect(() => {
		const key = `account-level:${user}`;
		let active = true;
		async function refresh() {
			try {
				const { account_level } = await v4Request<ActivityXpSummary>('/activity/xp-summary');
				if (!active || !account_level) return;
				const previous = Number(localStorage.getItem(key));
				if (previous >= account_level.level) return;
				localStorage.setItem(key, String(account_level.level));
				if (previous) change = { from: previous, to: account_level.level };
			} catch {
				/* Level notifications are optional when offline or storage is blocked. */
			}
		}
		void refresh();
		window.addEventListener('activity:xp', refresh);
		return () => {
			active = false;
			window.removeEventListener('activity:xp', refresh);
		};
	});
	$effect(() => {
		if (change && !paused) dialog.showModal();
	});
</script>

<dialog
	aria-label="Level akun naik"
	bind:this={dialog}
	onclose={() => (change = undefined)}
	class="m-auto rounded-3xl border-2 bg-background p-8 text-center text-foreground shadow-lg backdrop:bg-black/50"
>
	{#if change}
		<h2 class="text-lg font-bold">Level Naik!</h2>
		<p class="my-5 text-3xl font-bold text-primary-ink">{change.from} → {change.to}</p>
		<button
			class="rounded-xl bg-primary px-5 py-2 text-primary-foreground"
			onclick={() => dialog.close()}
		>
			Lanjutkan
		</button>
	{/if}
</dialog>
