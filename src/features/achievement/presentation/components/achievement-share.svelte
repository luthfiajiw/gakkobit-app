<script lang="ts">
	import { browser } from '$app/environment';
	import { Copy, Download, Share2 } from '@lucide/svelte';
	import { Button } from '$lib/components/ui/button';
	import * as Dialog from '$lib/components/ui/dialog';
	import type { Achievement } from '../../domain/entities/achievement.entity';
	import { createAchievementCard } from './achievement-card';

	let { item, tier }: { item: Achievement; tier?: string } = $props();
	let open = $state(false);
	let card = $state<{ file: File; url: string }>();
	let failed = $state(false);
	let sharing = $state(false);
	let message = $state('');
	const title = $derived(tier ? `${item.name} · ${tier}` : item.name);
	const canShare = browser && typeof navigator.share === 'function';
	const canShareImage = $derived(canShare && card && navigator.canShare?.({ files: [card.file] }));

	$effect(() => {
		card = undefined;
		if (!open) return;
		let active = true;
		let url: string | undefined;
		failed = false;
		message = '';
		createAchievementCard(item, tier).then(
			(file) => {
				if (!active) return;
				url = URL.createObjectURL(file);
				card = { file, url };
			},
			() => {
				if (active) failed = true;
			}
		);
		return () => {
			active = false;
			if (url) URL.revokeObjectURL(url);
		};
	});

	async function share() {
		sharing = true;
		message = '';
		try {
			if (card && canShareImage) {
				await navigator.share({ files: [card.file], title });
			} else {
				const text = `Saya meraih ${title} di Gakkobit. ${item.description}.`;
				if (canShare) await navigator.share({ title, text });
				else {
					await navigator.clipboard.writeText(text);
					message = 'Teks pencapaian disalin.';
				}
			}
		} catch (cause) {
			if (!(cause instanceof DOMException && cause.name === 'AbortError')) {
				message = 'Pencapaian gagal dibagikan.';
			}
		} finally {
			sharing = false;
		}
	}
</script>

<Dialog.Root bind:open>
	<Dialog.Trigger>
		{#snippet child({ props })}
			<Button variant="ghost" size="sm" {...props}><Share2 /> Bagikan</Button>
		{/snippet}
	</Dialog.Trigger>
	<Dialog.Content class="max-h-[90dvh] overflow-y-auto sm:max-w-md">
		<Dialog.Header>
			<Dialog.Title>Bagikan pencapaian</Dialog.Title>
			<Dialog.Description>{title}</Dialog.Description>
		</Dialog.Header>
		{#if card}
			<img
				src={card.url}
				alt="Saya meraih pencapaian {title} di Gakkobit!"
				class="mx-auto aspect-square w-full max-w-[55dvh] rounded-xl border"
			/>
		{:else if failed}
			<p role="alert">Gambar gagal dibuat. Tutup lalu buka kembali untuk mencoba lagi.</p>
		{:else}
			<p role="status" class="grid aspect-square place-items-center">Menyiapkan gambar…</p>
		{/if}
		{#if card || failed}
			<div class="flex flex-wrap gap-3 pb-1">
				{#if card}
					<Button
						class="flex-1"
						variant={canShareImage ? 'outline' : 'default'}
						href={card.url}
						download={card.file.name}
					>
						<Download /> Unduh PNG
					</Button>
				{/if}
				<Button
					class="flex-1"
					variant={canShareImage ? 'default' : 'outline'}
					disabled={sharing}
					onclick={share}
				>
					{#if canShareImage}
						<Share2 /> Bagikan gambar
					{:else if canShare}
						<Share2 /> Bagikan teks
					{:else}
						<Copy /> Salin teks
					{/if}
				</Button>
			</div>
		{/if}
		{#if message}<p role="status">{message}</p>{/if}
	</Dialog.Content>
</Dialog.Root>
