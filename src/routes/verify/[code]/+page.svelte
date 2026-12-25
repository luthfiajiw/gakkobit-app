<script lang="ts">
	import { resolve } from '$app/paths';
	import { ShieldCheck, CircleExclamationPoint as CircleAlert } from '@lucide/svelte';
	import logo from '$lib/assets/images/gakkobit-full-logo.webp';
	import * as Select from '$lib/components/ui/select';
	import type { PageProps } from './$types';

	let { data }: PageProps = $props();
	const copy = {
		id: { title: 'Verifikasi sertifikat', valid: 'Sertifikat valid', revoked: 'Sertifikat telah dicabut', superseded: 'Sertifikat telah digantikan', missing: 'Sertifikat tidak ditemukan', invalid: 'Format kode tidak valid', unavailable: 'Layanan verifikasi belum tersedia. Coba lagi nanti.', limited: 'Terlalu banyak permintaan. Coba lagi sebentar.', name: 'Nama pada sertifikat', course: 'Kursus', completed: 'Tanggal selesai', issued: 'Tanggal terbit', code: 'Kode', assessment: 'Lulus evaluasi internal Gakkobit.', note: 'Gakkobit menerbitkan sertifikat berdasarkan penyelesaian kursus. Nama dinyatakan sendiri oleh peserta.', another: 'Periksa kode lain' },
		en: { title: 'Certificate verification', valid: 'Valid certificate', revoked: 'Certificate revoked', superseded: 'Certificate replaced', missing: 'Certificate not found', invalid: 'Invalid verification code format', unavailable: 'Verification is unavailable. Try again later.', limited: 'Too many requests. Try again shortly.', name: 'Certificate recipient', course: 'Course', completed: 'Course completed', issued: 'Date issued', code: 'Code', assessment: 'Passed Gakkobit’s internal assessments.', note: 'Gakkobit issues this certificate for course completion. The learner provides their own name.', another: 'Check another code' },
		ja: { title: '修了証明書の確認', valid: '有効な修了証明書', revoked: '取り消された修了証明書', superseded: '再発行済みの修了証明書', missing: '証明書が見つかりません', invalid: '確認コードの形式が無効です', unavailable: '確認サービスを利用できません。しばらくしてからお試しください。', limited: 'リクエストが多すぎます。しばらくしてからお試しください。', name: '受講者名', course: 'コース', completed: '修了日', issued: '発行日', code: '確認コード', assessment: 'Gakkobitのコース内試験に合格しました。', note: 'Gakkobitはコース修了に基づいて証明書を発行します。受講者名は本人の申告によるものです。', another: '別のコードを確認' }
	};
	const languages = [
		{ value: 'id', label: 'Indonesia' },
		{ value: 'en', label: 'English' },
		{ value: 'ja', label: '日本語' }
	] satisfies { value: keyof typeof copy; label: string }[];
	let language = $state<keyof typeof copy>('id');
	let labels = $derived(copy[language]);
	let result = $derived(data.result);
	let status = $derived(result?.valid ? labels.valid : result?.status === 'revoked' ? labels.revoked : result?.status === 'superseded' ? labels.superseded : data.failure === 404 ? labels.missing : data.failure === 400 ? labels.invalid : data.failure === 429 ? labels.limited : labels.unavailable);
	function date(value: string | undefined) {
		return value ? new Intl.DateTimeFormat(language, { dateStyle: 'long', timeZone: 'UTC' }).format(new Date(value)) : '—';
	}
</script>

<svelte:head><title>{labels.title} · Gakkobit</title><meta name="robots" content="noindex, nofollow" /></svelte:head>

<main lang={language} class="mx-auto max-w-xl p-5 pt-12 sm:pt-20">
	<div class="space-y-6 rounded-2xl border bg-card p-6 shadow-sm">
		<div class="flex flex-wrap items-center justify-between gap-4">
			<a href={resolve('/')}><img src={logo} alt="Gakkobit" class="w-36" /></a>
			<Select.Root
				type="single"
				items={languages}
				value={language}
				onValueChange={(value) => {
					const selectedLanguage = languages.find((option) => option.value === value);
					if (selectedLanguage) language = selectedLanguage.value;
				}}
			>
				<Select.Trigger aria-label="Language" class="min-w-28">
					<Select.Value />
				</Select.Trigger>
				<Select.Content>
					{#each languages as option (option.value)}
						<Select.Item value={option.value} label={option.label}>{option.label}</Select.Item>
					{/each}
				</Select.Content>
			</Select.Root>
		</div>
		<h1 class="flex items-center gap-2 text-xl font-bold">
			{#if result?.valid}<ShieldCheck class="size-6 text-emerald-600" />{:else}<CircleAlert class="size-6 text-amber-600" />{/if}{status}
		</h1>
		{#if result?.valid}
			<dl class="grid grid-cols-2 gap-4 text-sm">
				<div class="col-span-2"><dt class="text-muted-foreground">{labels.name}</dt><dd class="break-words text-lg font-semibold">{result.recipient_name}</dd></div>
				<div class="col-span-2"><dt class="text-muted-foreground">{labels.course}</dt><dd>{result.course_title} · {result.course_level}</dd></div>
				<div><dt class="text-muted-foreground">{labels.completed}</dt><dd>{date(result.completed_at)}</dd></div>
				<div><dt class="text-muted-foreground">{labels.issued}</dt><dd>{date(result.issued_at)}</dd></div>
				<div class="col-span-2"><dt class="text-muted-foreground">{labels.code}</dt><dd class="font-mono">{result.certificate_code}</dd></div>
			</dl>
			{#if result.assessment_passed}<p class="text-sm">{labels.assessment}</p>{/if}
			<p class="border-t pt-4 text-sm text-muted-foreground">{labels.note}</p>
		{/if}
		<a class="text-sm font-medium underline" href={resolve('/verify')}>{labels.another}</a>
	</div>
</main>
