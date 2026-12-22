<script lang="ts">
	import { invalidateAll } from '$app/navigation';
	import { resolve } from '$app/paths';
	import { renderComponent } from '@tanstack/svelte-table';
	import { DataTable, type DataTableColumnDef } from '$lib/components/data-table';
	import { Button } from '$lib/components/ui/button';
	import * as Select from '$lib/components/ui/select';
	import type { PaginatedResult } from '$lib/models/pagination.model';
	import type { LeagueAdminMember } from '../../domain/entities/league-admin.entity';
	import { leagueAdminRepository } from '../../data/repositories/league-admin.repository.impl';
	import LeagueAdminAction from '../components/league-admin-action.svelte';

	let { members, flagged }: { members: PaginatedResult<LeagueAdminMember> | null; flagged: boolean } = $props();
	const actionId = $props.id();
	const actions = [
		{ value: 'adjust', label: 'Koreksi XP' },
		{ value: 'disqualify', label: 'Diskualifikasi minggu ini' }
	] satisfies { value: 'adjust' | 'disqualify'; label: string }[];
	let selected = $state<LeagueAdminMember | null>(null);
	let type = $state<(typeof actions)[number]['value']>('adjust');
	let delta = $state<number | undefined>();
	let reason = $state('');
	let busy = $state(false);
	let message = $state('');

	const columns: DataTableColumnDef<LeagueAdminMember>[] = [
		{ accessorKey: 'display_name', header: 'Peserta' },
		{ accessorKey: 'group_id', header: 'Grup' },
		{ accessorKey: 'xp', header: 'XP' },
		{ id: 'status', header: 'Status', cell: ({ row }) => row.original.withdrawn ? 'Keluar' : row.original.flagged ? 'Perlu ditinjau' : 'Aktif' },
		{ id: 'actions', header: 'Tindakan', cell: ({ row }) => renderComponent(LeagueAdminAction, {
			disabled: row.original.withdrawn,
			select: () => { selected = row.original; reason = ''; delta = undefined; }
		}) }
	];

	async function moderate(event: SubmitEvent) {
		event.preventDefault();
		if (!selected || (type === 'adjust' && !delta)) return;
		busy = true;
		message = '';
		try {
			await leagueAdminRepository.moderate(selected.user_id, reason, type === 'disqualify' ? null : delta!);
			selected = null;
			message = 'Tindakan moderasi disimpan.';
			await invalidateAll();
		} catch (cause) {
			message = cause instanceof Error ? cause.message : 'Moderasi gagal disimpan.';
		} finally {
			busy = false;
		}
	}
</script>

<svelte:head><title>Moderasi liga · Gakkobit</title></svelte:head>

<div class="space-y-4">
	<h1 class="text-2xl font-bold">Moderasi liga</h1>
	<a class="text-sm underline" href={resolve('/admin/leagues') + (flagged ? '' : '?flagged=1')}>{flagged ? 'Semua peserta' : 'Tampilkan peserta yang perlu ditinjau'}</a>
	<p class="text-sm" aria-live="polite">{message}</p>
	{#if selected}
		<form class="space-y-3 rounded-lg border bg-card p-4" onsubmit={moderate}>
			<h2 class="font-semibold">{selected.display_name}</h2>
			<div class="flex flex-wrap items-center gap-1 text-sm">
				<label for={actionId}>Tindakan</label>
				<Select.Root
					type="single"
					items={actions}
					value={type}
					onValueChange={(value) => {
						const action = actions.find((action) => action.value === value);
						if (action) type = action.value;
					}}
				>
					<Select.Trigger id={actionId} class="min-w-48">
						<Select.Value />
					</Select.Trigger>
					<Select.Content>
						{#each actions as action (action.value)}
							<Select.Item value={action.value} label={action.label}>{action.label}</Select.Item>
						{/each}
					</Select.Content>
				</Select.Root>
			</div>
			{#if type === 'adjust'}
				<label class="block text-sm">Perubahan XP
					<input class="rounded-md border bg-background p-2" type="number" min="-1000000" max="1000000" required bind:value={delta} />
				</label>
			{/if}
			<label class="block text-sm">Alasan
				<textarea class="block w-full rounded-md border bg-background p-2" required maxlength="1000" bind:value={reason}></textarea>
			</label>
			<Button type="submit" disabled={busy}>Simpan tindakan</Button>
			<Button variant="outline" onclick={() => (selected = null)}>Batal</Button>
		</form>
	{/if}
	{#if members}
		<DataTable data={members.items} {columns} meta={members.meta} searchPlaceholder="Cari nama peserta" />
	{:else}
		<p>Daftar peserta belum tersedia.</p>
	{/if}
</div>
