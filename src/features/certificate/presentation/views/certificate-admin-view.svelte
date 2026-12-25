<script lang="ts">
	import { invalidateAll } from '$app/navigation';
	import { renderComponent } from '@tanstack/svelte-table';
	import { DataTable, type DataTableColumnDef } from '$lib/components/data-table';
	import type { PaginatedResult } from '$lib/models/pagination.model';
	import { Button } from '$lib/components/ui/button';
	import {
		reissueCertificateAdminUseCase,
		revokeCertificateAdminUseCase
	} from '$dependencies/certificate.dependency';
	import type {
		Certificate,
		CertificateCorrection
	} from '../../domain/entities/certificate.entity';
	import CertificateAdminAction from '../components/certificate-admin-action.svelte';

	let { documents, corrections }: { documents: PaginatedResult<Certificate> | null; corrections: CertificateCorrection[] | null } = $props();
	let selection = $state<{ id: string; title: string; action: 'revoke' | 'reissue' } | null>(null);
	let reason = $state('');
	let busy = $state(false);
	let message = $state('');

	const documentColumns: DataTableColumnDef<Certificate>[] = [
		{ accessorKey: 'certificate_code', header: 'Kode' },
		{ accessorKey: 'recipient_name', header: 'Nama' },
		{ accessorKey: 'course_title', header: 'Kursus' },
		{ accessorKey: 'status', header: 'Status' },
		{ id: 'actions', header: 'Tindakan', cell: ({ row }) => row.original.status === 'issued'
			? renderComponent(CertificateAdminAction, {
				label: 'Cabut', select: () => { selection = { id: row.original.id, title: row.original.certificate_code, action: 'revoke' }; reason = ''; }
			}) : '—'
		}
	];
	const correctionColumns: DataTableColumnDef<CertificateCorrection>[] = [
		{ accessorKey: 'requested_name', header: 'Nama usulan' },
		{ accessorKey: 'certificate_id', header: 'ID sertifikat' },
		{ id: 'actions', header: 'Tindakan', cell: ({ row }) => renderComponent(CertificateAdminAction, {
			label: 'Terbitkan pengganti',
			select: () => { selection = { id: row.original.certificate_id, title: row.original.requested_name, action: 'reissue' }; reason = ''; }
		})}
	];

	async function save(event: SubmitEvent) {
		event.preventDefault();
		if (!selection) return;
		busy = true;
		message = '';
		try {
			if (selection.action === 'revoke') {
				await revokeCertificateAdminUseCase.exec(selection.id, reason);
				message = 'Sertifikat dicabut.';
			} else {
				await reissueCertificateAdminUseCase.exec(selection.id, reason);
				message = 'Sertifikat pengganti sedang diterbitkan.';
			}
			selection = null;
			await invalidateAll();
		} catch (cause) {
			message = cause instanceof Error ? cause.message : 'Tindakan gagal diproses.';
		} finally {
			busy = false;
		}
	}
</script>

<svelte:head><title>Kelola sertifikat · Gakkobit</title></svelte:head>

<div class="space-y-5">
	<h1 class="text-2xl font-bold">Kelola sertifikat</h1>
	<p class="text-sm" aria-live="polite">{message}</p>
	{#if selection}
		<form class="space-y-3 rounded-lg border bg-card p-4" onsubmit={save}>
			<h2 class="font-semibold">{selection.action === 'revoke' ? 'Cabut sertifikat' : 'Setujui penerbitan pengganti'} · {selection.title}</h2>
			<label class="block text-sm">Alasan
				<textarea class="block w-full rounded-md border bg-background p-2" required maxlength="1000" bind:value={reason}></textarea>
			</label>
			<Button type="submit" disabled={busy}>Simpan tindakan</Button>
			<Button variant="outline" onclick={() => (selection = null)}>Batal</Button>
		</form>
	{/if}
	{#if documents}
		<DataTable data={documents.items} columns={documentColumns} meta={documents.meta} searchPlaceholder="Cari kode atau judul kursus" />
	{:else}
		<p>Daftar sertifikat belum tersedia.</p>
	{/if}
	<h2 class="text-lg font-semibold">Permintaan koreksi nama</h2>
	{#if corrections}
		<DataTable data={corrections} columns={correctionColumns} showSearch={false} showPagination={false} />
	{:else}
		<p>Daftar koreksi belum tersedia.</p>
	{/if}
</div>
