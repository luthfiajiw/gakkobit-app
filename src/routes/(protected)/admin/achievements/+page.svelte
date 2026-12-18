<script lang="ts">
	import { renderComponent } from '@tanstack/svelte-table';
	import { invalidateAll } from '$app/navigation';
	import { DataTable, type DataTableColumnDef } from '$lib/components/data-table';
	import { Button } from '$lib/components/ui/button';
	import type { Achievement } from '$features/achievement/domain/entities/achievement.entity';
	import AchievementAdminEdit from '$features/achievement/presentation/components/achievement-admin-edit.svelte';
	import { achievementAdminRepository } from '$features/achievement/data/repositories/achievement-admin.repository.impl';
	import type { PageProps } from './$types';

	let { data }: PageProps = $props();
	let selected = $state<Achievement | null>(null);
	let targets = $state<(number | undefined)[]>([]);
	let reason = $state('');
	let message = $state('');
	let saving = $state(false);
	const tiers = ['Bronze', 'Silver', 'Gold', 'Diamond'];

	const columns: DataTableColumnDef<Achievement>[] = [
		{ accessorKey: 'name', header: 'Pencapaian' },
		{ accessorKey: 'description', header: 'Syarat' },
		{ id: 'targets', header: 'Target', cell: ({ row }) => row.original.targets.join(' · ') },
		{ id: 'actions', header: 'Tindakan', cell: ({ row }) => row.original.targets.length === 4
			? renderComponent(AchievementAdminEdit, { edit: () => {
				selected = row.original; targets = [...row.original.targets]; reason = '';
			} }) : '—' }
	];

	async function save(event: SubmitEvent) {
		event.preventDefault();
		if (!selected) return;
		saving = true;
		message = '';
		try {
			await achievementAdminRepository.targets(selected.code, targets.map(Number), reason);
			selected = null;
			message = 'Target baru disimpan.';
			await invalidateAll();
		} catch (cause) {
			message = cause instanceof Error ? cause.message : 'Perubahan gagal disimpan.';
		} finally {
			saving = false;
		}
	}
</script>

<svelte:head><title>Kelola pencapaian · Gakkobit</title></svelte:head>
<div class="space-y-4">
	<h1 class="text-2xl font-bold">Kelola pencapaian</h1>
	<p class="text-sm" aria-live="polite">{message}</p>
	{#if selected}
		<form class="space-y-4 rounded-xl border bg-card p-5" onsubmit={save}>
			<h2 class="font-semibold">{selected.name}</h2>
			<div class="grid grid-cols-2 gap-3 sm:grid-cols-4">
				{#each tiers as tier, i (tier)}
					<label class="space-y-1 text-sm">{tier}
						<input type="number" min="1" max="100000000" required class="block w-full rounded-md border bg-background p-2" bind:value={targets[i]} />
					</label>
				{/each}
			</div>
			<label class="block text-sm">Alasan
				<textarea required maxlength="1000" class="block w-full rounded-md border bg-background p-2" bind:value={reason}></textarea>
			</label>
			<Button type="submit" disabled={saving}>Simpan target</Button>
			<Button variant="outline" onclick={() => (selected = null)}>Batal</Button>
		</form>
	{/if}
	{#if data.items}<DataTable data={data.items} {columns} showSearch={false} showPagination={false} />{:else}<p>Katalog belum dapat dimuat.</p>{/if}
</div>
