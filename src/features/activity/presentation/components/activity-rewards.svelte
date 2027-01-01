<script lang="ts">
	import { onMount } from 'svelte';
	import { getActivityXpSummaryUseCase } from '$dependencies/activity.dependency';
	import type { AccountLevel } from '../../domain/entities/activity.entity';
	import { combineXp, type XpAward, type XpCombo } from '../models/activity-xp-toast.model';
	import LevelUp from './activity-level-up.svelte';
	import XpHud from './activity-xp-hud.svelte';

	let {
		user,
		paused,
		celebrate = true
	}: { user: string; paused: boolean; celebrate?: boolean } = $props();
	let level = $state<number>();
	let reward = $state.raw<{
		combo: XpCombo;
		previous?: AccountLevel;
		target: Promise<AccountLevel | null>;
	}>();

	// The protected layout keys this component by user, across activity navigation.
	onMount(() => {
		const key = `account-level:${user}`;
		let version = 0;
		let account: AccountLevel | undefined;
		async function refresh() {
			const request = ++version;
			let next: AccountLevel | null | undefined;
			try {
				next = (await getActivityXpSummaryUseCase.exec()).account_level;
			} catch {
				// The award still contains daily progress when the level service is offline.
				return null;
			}
			if (request !== version || !next) return null;
			let previous = account?.level;
			account = next;
			if (celebrate) {
				try {
					previous = Number(localStorage.getItem(key)) || previous;
					if (!previous || previous < next.level) localStorage.setItem(key, String(next.level));
				} catch {
					// Use the in-memory baseline when storage is blocked.
				}
				if (previous && previous < next.level) level = next.level;
			}
			return next;
		}

		function receive(event: Event) {
			const award = (event as CustomEvent<XpAward>).detail;
			reward = { combo: combineXp(reward?.combo, award), previous: account, target: refresh() };
		}
		void refresh();
		window.addEventListener('activity:xp', receive);
		return () => {
			version++;
			window.removeEventListener('activity:xp', receive);
		};
	});
</script>

{#if reward}
	<XpHud {user} {...reward} onfinish={() => (reward = undefined)} />
{:else if level !== undefined && !paused && celebrate}
	<LevelUp {user} {level} ondismiss={() => (level = undefined)} />
{/if}
