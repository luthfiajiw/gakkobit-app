<script lang="ts">
	import { resolve } from '$app/paths';
	import { onMount, untrack } from 'svelte';
	import { Download, ExternalLink, Share2 } from '@lucide/svelte';
	import certificate from '$lib/assets/images/course-certificate.svg';
	import IllustratedPageHeader from '$lib/components/illustrated-page-header.svelte';
	import { Button } from '$lib/components/ui/button';
	import {
		getCertificatesUseCase,
		issueCertificateUseCase,
		previewCertificateUseCase,
		requestCertificateCorrectionUseCase,
		retryCertificateUseCase
	} from '$dependencies/certificate.dependency';
	import type { AvailableCertificateCourse, Certificate, CertificateEligibility } from '../../domain/entities/certificate.entity';

	let { course, eligibility, initial, available, defaultName }: {
		course: string | null; eligibility: CertificateEligibility | null;
		initial: Certificate[] | null; available: AvailableCertificateCourse[]; defaultName: string;
	} = $props();

	let documents = $state(untrack(() => initial));
	let name = $state(untrack(() => defaultName));
	let confirmed = $state(false);
	let consent = $state(false);
	let busy = $state(false);
	let message = $state('');
	let previewURL = $state('');
	let correctionID = $state('');
	let correctedName = $state('');
	const date = new Intl.DateTimeFormat('id-ID', { dateStyle: 'long', timeZone: 'UTC' });
	const labels = {
		generating: 'Sedang dibuat', issued: 'Terbit', failed: 'Pembuatan gagal',
		revoked: 'Dicabut', superseded: 'Digantikan'
	};
	const input = $derived({ course_id: course ?? '', recipient_name: name, name_confirmed: confirmed, verification_consent: consent });
	const current = $derived(documents?.find((document) => document.course_id === course));

	onMount(() => {
		const interval = setInterval(async () => {
			if (busy || document.hidden || !documents?.some((item) => item.status === 'generating')) return;
			const next = await getCertificatesUseCase.exec().catch(() => null);
			if (next && !busy) documents = next;
		}, 3000);
		return () => {
			clearInterval(interval);
			if (previewURL) URL.revokeObjectURL(previewURL);
		};
	});

	function upsert(item: Certificate) {
		documents = [item, ...(documents?.filter((existing) => existing.id !== item.id) ?? [])];
	}

	async function action(task: () => Promise<void>) {
		busy = true;
		message = '';
		try { await task(); }
		catch (cause) { message = cause instanceof Error ? cause.message : 'Permintaan gagal diproses.'; }
		finally { busy = false; }
	}

	async function preview() {
		await action(async () => {
			const blob = await previewCertificateUseCase.exec(input);
			if (previewURL) URL.revokeObjectURL(previewURL);
			previewURL = URL.createObjectURL(blob);
		});
	}

	async function share(item: Certificate) {
		const url = new URL(resolve('/verify/[code]', { code: item.certificate_code }), window.location.origin).href;
		try {
			if (navigator.share) await navigator.share({ title: item.course_title, url });
			else {
				await navigator.clipboard.writeText(url);
				message = 'Tautan verifikasi disalin.';
			}
		} catch (cause) {
			if (!(cause instanceof DOMException && cause.name === 'AbortError')) message = 'Tautan gagal dibagikan.';
		}
	}
</script>

<svelte:head><title>Sertifikat · Gakkobit</title></svelte:head>

<div class="mx-auto flex flex-col gap-6 p-4 pb-6 sm:p-6 sm:pb-8">
	<IllustratedPageHeader title="Sertifikat kursus" image={certificate}>
		{#snippet description()}
			Selesaikan semua modul wajib untuk membuat sertifikat PDF.
		{/snippet}
	</IllustratedPageHeader>
	{#if course && !current}
		{#if eligibility?.eligible && eligibility.status === 'available'}
			<form class="space-y-4 rounded-xl border bg-card p-5" onsubmit={(event) => {
				event.preventDefault();
				action(async () => { upsert(await issueCertificateUseCase.exec(input)); message = 'Penerbitan sertifikat dimulai.'; });
			}}>
				<h2 class="text-lg font-semibold">{eligibility.course_title}</h2>
				<div class="space-y-1">
					<label class="block font-medium" for="recipient">Nama lengkap pada sertifikat</label>
					<input class="w-full rounded-md border bg-background p-2.5" id="recipient" maxlength="120" required bind:value={name} oninput={() => { confirmed = false; }} />
					<p class="text-sm text-muted-foreground">Gunakan nama sesuai paspor jika dokumen akan dipakai untuk melamar kerja.</p>
				</div>
				<label class="flex items-start gap-2 text-sm"><input class="mt-1" type="checkbox" bind:checked={confirmed} /> Saya sudah memeriksa nama pada sertifikat.</label>
				<label class="flex items-start gap-2 text-sm"><input class="mt-1" type="checkbox" bind:checked={consent} /> Saya setuju nama dan rincian kursus dapat dilihat oleh siapa saja yang memiliki kode verifikasi.</label>
				<div class="flex flex-wrap gap-2">
					<Button type="button" variant="outline" disabled={busy || !name.trim()} onclick={preview}>Buat pratinjau</Button>
					{#if previewURL}<a class="self-center text-sm underline" href={previewURL} target="_blank" rel="noreferrer">Buka pratinjau PDF</a>{/if}
					<Button type="submit" disabled={busy || !confirmed || !consent || !name.trim()}>Terbitkan sertifikat</Button>
				</div>
			</form>
		{:else if eligibility?.status === 'locked'}
			<p class="rounded-xl border bg-card p-5">Selesaikan modul wajib di {eligibility.course_title} untuk membuat sertifikat.</p>
		{:else if !eligibility}
			<p>Status kelulusan kursus belum tersedia.</p>
		{/if}
	{/if}
	<p class="text-sm" aria-live="polite">{message}</p>
	{#each available.filter((item) => item.course_id !== course && !documents?.some((cert) => cert.course_id === item.course_id)) as item (item.course_id)}
		<article class="flex flex-wrap items-center justify-between gap-3 rounded-xl border bg-card p-5">
			<div><h2 class="font-semibold">{item.course_title}</h2><p class="text-sm text-muted-foreground">Selesai {date.format(new Date(item.completed_at))}</p></div>
			<Button href={resolve('/certificates') + '?course=' + encodeURIComponent(item.course_id)}>Buat sertifikat</Button>
		</article>
	{/each}
	{#if documents === null}
		<p>Daftar sertifikat belum dapat dimuat.</p>
	{:else if documents.length === 0 && !eligibility?.eligible}
		<a class="underline" href={resolve('/courses')}>Lihat kursus saya</a>
	{/if}
	{#each documents ?? [] as item (item.id)}
		<article class="space-y-3 rounded-xl border bg-card p-5">
			<h2 class="text-lg font-semibold">{item.course_title}</h2>
			<p class="text-sm">{item.recipient_name} · {labels[item.status]}</p>
			{#if item.issued_at}<p class="text-sm text-muted-foreground">Terbit {date.format(new Date(item.issued_at))}</p>{/if}
			{#if item.status === 'issued'}
				<div class="flex flex-wrap gap-2">
					<Button href={'/api/v1/certificates/' + item.id + '/download'}><Download class="size-4" /> Unduh PDF</Button>
					<Button variant="outline" href={resolve('/verify/[code]', { code: item.certificate_code })}><ExternalLink class="size-4" /> Verifikasi</Button>
					<Button variant="outline" onclick={() => share(item)}><Share2 class="size-4" /> Bagikan</Button>
					<Button variant="ghost" onclick={() => { correctionID = item.id; correctedName = item.recipient_name; }}>Koreksi nama</Button>
				</div>
				{#if correctionID === item.id}
					<form class="space-y-2" onsubmit={(event) => {
						event.preventDefault();
						action(async () => {
							await requestCertificateCorrectionUseCase.exec(item.id, correctedName);
							correctionID = '';
							message = 'Koreksi nama telah diajukan.';
						});
					}}>
						<label class="block text-sm font-medium" for={'correction-' + item.id}>Nama yang benar</label>
						<input class="rounded-md border bg-background p-2" id={'correction-' + item.id} bind:value={correctedName} required maxlength="120" />
						<Button type="submit" disabled={busy}>Ajukan koreksi</Button>
					</form>
				{/if}
			{:else if item.status === 'failed'}
				<Button variant="outline" disabled={busy} onclick={() => action(async () => upsert(await retryCertificateUseCase.exec(item.id)))}>Coba lagi</Button>
			{/if}
		</article>
	{/each}
</div>
