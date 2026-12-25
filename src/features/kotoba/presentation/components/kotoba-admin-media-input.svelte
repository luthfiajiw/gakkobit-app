<script lang="ts">
	import { onDestroy } from 'svelte';
	import { ImagePlus, LoaderCircle, Trash as Trash2, Upload } from '@lucide/svelte';
	import { Button } from '$lib/components/ui/button';
	import Cover from '$features/kotoba/presentation/components/kotoba-admin-cover.svelte';
	import type { KotobaMediaKind } from '$features/kotoba/domain/entities/kotoba-api.entity';
	import {
		validateKotobaAdminMedia,
		type KotobaAdminMedia
	} from '$features/kotoba/presentation/models/kotoba-admin.model';
	let {
		kind = 'cover',
		value = $bindable(null),
		id,
		label,
		error = ''
	}: {
		kind?: KotobaMediaKind;
		value?: KotobaAdminMedia | null;
		id: string;
		label: string;
		error?: string;
	} = $props();
	let fileError = $state('');
	let reading = $state(false);
	let fileInput = $state<HTMLInputElement>(null!);
	let readVersion = 0;
	const message = $derived(fileError || error);
	onDestroy(() => {
		readVersion++;
	});

	async function selectFile(event: Event) {
		const input = event.currentTarget as HTMLInputElement;
		const file = input.files?.[0];
		input.value = '';
		if (!file) return;
		const version = ++readVersion;
		fileError = validateKotobaAdminMedia(file, kind);
		reading = false;
		if (fileError) return;
		reading = true;
		const url = URL.createObjectURL(file);
		try {
			const image = new Image();
			image.src = url;
			await image.decode();
		} catch {
			if (version === readVersion) fileError = 'Gambar tidak dapat dibaca. Pilih gambar lain.';
			return;
		} finally {
			URL.revokeObjectURL(url);
			if (version === readVersion) reading = false;
		}
		if (version !== readVersion) return;
		value = { file, url: '' };
	}

	function remove() {
		readVersion++;
		reading = false;
		value = null;
		fileError = '';
	}
</script>

<div class="flex min-w-0 flex-col gap-2" data-media={kind} aria-busy={reading}>
	<label for={id} class="block text-sm font-medium">{label}</label>
	<div class={value ? 'grid min-w-0 gap-4 sm:grid-cols-2' : 'space-y-2'}>
		{#if value}
			<div class="relative min-w-0">
				<Cover media={value} alt="Preview cover topik" class="h-32 w-full min-w-0" />
			</div>
		{/if}
		<div
			class="flex min-w-0 flex-col justify-center gap-2 rounded-xl border border-dashed bg-muted/30 p-3 sm:p-4"
		>
			<ImagePlus class="size-5 text-primary-ink" aria-hidden="true" />
			<p class="text-xs leading-relaxed text-muted-foreground">
				PNG atau JPG, maksimal 2 MiB. Rekomendasi 1200 × 400.
			</p>
			{#if value?.file}<p class="truncate text-xs font-medium" title={value.file.name}>
					{value.file.name}
				</p>{/if}
			<div class="flex flex-wrap items-center gap-2">
				<Button variant="outline" size="sm" onclick={() => fileInput.click()} disabled={reading}>
					{#if reading}<LoaderCircle class="size-4 animate-spin" />{:else}<Upload
							class="size-4"
						/>{/if}
					{value ? 'Ganti' : 'Unggah'} Cover
				</Button>
				{#if value}
					<Button variant="ghost" size="icon-sm" aria-label={`Hapus ${label}`} onclick={remove}>
						<Trash2 class="size-4 text-destructive" />
					</Button>
				{/if}
			</div>
		</div>
	</div>
	<input
		type="file"
		{id}
		bind:this={fileInput}
		class="sr-only"
		tabindex={-1}
		accept=".png,.jpg,.jpeg,image/png,image/jpeg"
		aria-invalid={Boolean(message)}
		aria-describedby={message ? `${id}-error` : undefined}
		onchange={selectFile}
	/>
	{#if message}<p id={`${id}-error`} class="text-xs text-destructive" role="alert">
			{message}
		</p>{/if}
</div>
