<script lang="ts">
	import { enhance } from '$app/forms';
	import { resolve } from '$app/paths';
	import logoFull from '$lib/assets/images/gakkobit-full-logo.webp';
	import { Button } from '$lib/components/ui/button/index.js';
	import * as Card from '$lib/components/ui/card/index.js';
	import { CircleExclamationPoint as AlertCircle, CircleCheck as CheckCircle2, House, MailX, Settings2 } from '@lucide/svelte';
	import type { PageProps } from './$types';

	let { data, form }: PageProps = $props();
	let isSubmitting = $state(false);

	const errorMessage = $derived(form?.error ?? data.error);
	const isCompleted = $derived(Boolean(form?.success));
	const canConfirm = $derived(Boolean(data.token) && !isCompleted);
</script>

<svelte:head>
	<title>Berhenti Berlangganan Pengingat Email - Gakkobit</title>
	<meta
		name="description"
		content="Konfirmasi status berhenti berlangganan pengingat email harian Gakkobit."
	/>
</svelte:head>

<main
	class="flex min-h-svh flex-col items-center justify-center bg-dusk-50 px-4 py-10 dark:bg-muted"
>
	<div class="flex w-full max-w-md flex-col items-center gap-6">
		<a href={resolve('/')} aria-label="Beranda Gakkobit">
			<img src={logoFull} alt="Gakkobit" class="h-10 object-contain" />
		</a>

		<Card.Root class="w-full shadow-sm">
			<Card.Content class="flex flex-col items-center gap-5 px-6 py-8 text-center sm:px-8">
				{#if isCompleted}
					<div
						class="flex size-14 items-center justify-center rounded-2xl bg-emerald-100 text-emerald-600 dark:bg-emerald-950/60 dark:text-emerald-400"
					>
						<CheckCircle2 class="size-8" />
					</div>

					<div class="space-y-1.5">
						<h1 class="text-xl font-bold tracking-tight text-foreground sm:text-2xl">
							Pengingat Email Dinonaktifkan
						</h1>
						<p class="text-sm leading-relaxed text-muted-foreground">
							{form?.message || 'Pengingat email harian berhasil dinonaktifkan.'} Anda tetap dapat mengaktifkannya
							kembali kapan saja melalui halaman Preferensi Belajar.
						</p>
					</div>
				{:else if canConfirm}
					<div
						class="flex size-14 items-center justify-center rounded-2xl bg-amber-100 text-amber-700 dark:bg-amber-950/60 dark:text-amber-300"
					>
						<MailX class="size-8" />
					</div>

					<div class="space-y-1.5">
						<h1 class="text-xl font-bold tracking-tight text-foreground sm:text-2xl">
							Nonaktifkan Pengingat Email?
						</h1>
						<p class="text-sm leading-relaxed text-muted-foreground">
							Konfirmasi untuk berhenti menerima pengingat belajar harian melalui email. Anda tetap
							dapat mengaktifkannya kembali kapan saja di halaman Preferensi Belajar.
						</p>
					</div>

					{#if errorMessage}
						<div
							class="flex w-full items-start gap-2 rounded-xl border border-destructive/20 bg-destructive/10 px-3.5 py-2.5 text-left text-xs text-destructive"
							role="alert"
						>
							<AlertCircle class="mt-0.5 size-4 shrink-0" />
							<span>{errorMessage}</span>
						</div>
					{/if}

					<form
						method="POST"
						class="w-full"
						use:enhance={() => {
							isSubmitting = true;
							return async ({ update }) => {
								try {
									await update();
								} finally {
									isSubmitting = false;
								}
							};
						}}
					>
						<input type="hidden" name="token" value={data.token} />
						<Button
							type="submit"
							class="w-full"
							disabled={isSubmitting}
							isLoading={isSubmitting}
						>
							Nonaktifkan Pengingat Email
						</Button>
					</form>
				{:else}
					<div
						class="flex size-14 items-center justify-center rounded-2xl bg-destructive/10 text-destructive"
					>
						<MailX class="size-8" />
					</div>

					<div class="space-y-1.5">
						<h1 class="text-xl font-bold tracking-tight text-foreground sm:text-2xl">
							Tautan Tidak Valid
						</h1>
						<div
							class="mt-2 flex items-start gap-2 rounded-xl border border-destructive/20 bg-destructive/10 px-3.5 py-2.5 text-left text-xs text-destructive"
							role="alert"
						>
							<AlertCircle class="mt-0.5 size-4 shrink-0" />
							<span>
								{errorMessage || 'Tautan berhenti berlangganan tidak valid atau sudah kedaluwarsa.'}
							</span>
						</div>
						<p class="pt-1 text-xs leading-relaxed text-muted-foreground">
							Anda tetap dapat mengatur atau mematikan pengingat email secara langsung di halaman
							Preferensi Belajar pada akun Anda.
						</p>
					</div>
				{/if}

				<div class="flex w-full flex-col gap-2.5 pt-2 sm:flex-row sm:justify-center">
					<Button href={`${resolve('/profile')}?tab=learning`} variant="outline" class="gap-2">
						<Settings2 class="size-4" />
						Kelola Preferensi
					</Button>
					<Button href={resolve('/dashboard')} variant="outline" class="gap-2">
						<House class="size-4" />
						Ke Dashboard
					</Button>
				</div>
			</Card.Content>
		</Card.Root>
	</div>
</main>
