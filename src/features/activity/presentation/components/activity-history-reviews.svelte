<script lang="ts">
	import { activityRepository } from '$dependencies/activity.dependency';
	import { Button } from '$lib/components/ui/button/index.js';
	import type { ActivityHistoryItem } from '../../domain/entities/activity-history.entity';

	let {
		action,
		search,
		time
	}: {
		action: NonNullable<ActivityHistoryItem['action']>;
		search: string;
		time: Intl.DateTimeFormat;
	} = $props();
	let items = $state<ActivityHistoryItem[]>([]);
	let nextCursor = $state<string | undefined>();
	let loaded = $state(false);
	let loading = $state(false);
	let error = $state(false);
	const ratingLabels = ['Ulangi', 'Sulit', 'Baik', 'Mudah'];

	async function load() {
		if (loading) return;
		loading = true;
		error = false;
		const query = new URLSearchParams({ date: action.target_id, item_type: action.target, search });
		if (action.as_of) query.set('as_of', action.as_of);
		if (nextCursor) query.set('cursor', nextCursor);
		try {
			const result = await activityRepository.getHistory(query, true);
			items = [...items, ...result.items];
			nextCursor = result.pagination.next_cursor;
			loaded = true;
		} catch {
			error = true;
		} finally {
			loading = false;
		}
	}
</script>

<details
	class="pt-1"
	ontoggle={(event) => {
		if (event.currentTarget.open && !loaded && !error) void load();
	}}
>
	<summary class="w-fit cursor-pointer text-sm font-medium text-primary-ink">
		Lihat rincian ulasan
	</summary>
	<ul class="mt-2 space-y-1">
		{#each items as item (item.id)}
			<li
				class="flex flex-wrap justify-between gap-x-3 rounded-md px-2 py-1 text-sm"
				class:bg-muted={item.metadata.is_match}
			>
				<span>
					{#if item.metadata.is_match}<mark class="bg-transparent font-bold text-foreground">
							{item.title}
						</mark>
					{:else}{item.title}{/if}
					{[item.metadata.reading, item.metadata.meaning]
						.filter(Boolean)
						.map((value) => ` · ${value}`)
						.join('')}
				</span>
				<span class="text-muted-foreground">
					{ratingLabels[(item.metadata.rating ?? 0) - 1] ?? ''} ·
					<time datetime={item.occurred_at}>{time.format(new Date(item.occurred_at))}</time>
				</span>
			</li>
		{/each}
	</ul>
	{#if loading}<p role="status" class="text-sm text-muted-foreground">Memuat ulasan…</p>{/if}
	{#if error}<p role="alert" class="text-sm text-destructive">Rincian ulasan gagal dimuat.</p>{/if}
	{#if !loading && (error || nextCursor)}
		<Button size="sm" variant="outline" class="mt-2" onclick={load}>
			{error ? 'Coba lagi' : 'Muat ulasan lain'}
		</Button>
	{/if}
</details>
