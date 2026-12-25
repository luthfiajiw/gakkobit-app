<script lang="ts">
	import type { Pathname } from '$app/types';
	import { resolve } from '$app/paths';
	import { goto } from '$app/navigation';
	import { Button } from '$lib/components/ui/button';
	import * as Card from '$lib/components/ui/card';
	import { CircleExclamationPoint as CircleAlertIcon, LoaderCircle } from '@lucide/svelte';

	interface Props {
		variant: 'loading' | 'error' | 'empty';
		backHref: string;
		errorMessage?: string | null;
		isSubmitting?: boolean;
		onRetry?: () => void;
	}

	let {
		variant,
		backHref,
		errorMessage = null,
		isSubmitting = false,
		onRetry
	}: Props = $props();
</script>

<Card.Root class="mx-auto mt-12 w-full max-w-xl">
	<Card.Content class="flex flex-col items-center py-12 text-center">
		{#if variant === 'loading'}
			<LoaderCircle class="size-10 animate-spin text-primary" />
			<h1 class="mt-4 text-xl font-extrabold">Memuat set soal...</h1>
			<p class="mt-2 text-sm text-muted-foreground">
				Sedang menyiapkan sesi pengerjaan Anda. Mohon tunggu sebentar.
			</p>
		{:else if variant === 'error'}
			<CircleAlertIcon class="size-12 text-red-500" />
			<h1 class="mt-4 text-xl font-extrabold">Set soal tidak dapat dimuat</h1>
			<p class="mt-2 text-sm text-red-600 dark:text-red-400">
				{errorMessage || 'Detail set soal tidak tersedia.'}
			</p>
		{:else}
			<h1 class="text-xl font-extrabold">Belum ada soal</h1>
			<p class="mt-2 text-sm text-muted-foreground">Set soal ini belum memiliki pertanyaan.</p>
		{/if}

		{#if variant !== 'loading'}
			<div class="mt-6 flex flex-wrap items-center justify-center gap-3">
				{#if variant === 'error' && onRetry}
					<Button type="button" onclick={onRetry} disabled={isSubmitting}>Coba lagi</Button>
				{/if}
				<Button
					type="button"
					variant={variant === 'error' && onRetry ? 'outline' : 'default'}
					onclick={() => goto(resolve(backHref as Pathname))}
					disabled={isSubmitting}
				>
					Kembali ke materi
				</Button>
			</div>
		{/if}
	</Card.Content>
</Card.Root>
