<script lang="ts">
	import { Badge } from '$lib/components/ui/badge/index.js';
	import { Button } from '$lib/components/ui/button/index.js';
	import * as Card from '$lib/components/ui/card/index.js';
	import { kotobaTypeLabels, type KotobaType } from '$features/kotoba/domain/entities/kotoba.entity';
	import { kotobaTypeBadgeClasses } from '$features/kotoba/presentation/models/kotoba-vocabulary.model';
	import type { SrsSessionCard } from '../../domain/entities/srs.entity';
	import { cn } from '$lib/utils.js';
	import { Eye, Sparkles, Square, Volume2 } from '@lucide/svelte';

	interface Props {
		card: SrsSessionCard;
		revealed: boolean;
		isPlayingAudio: boolean;
		audioError?: string | null;
		onReveal: () => void;
		onPlayAudio: () => void;
	}

	let {
		card,
		revealed,
		isPlayingAudio,
		audioError = null,
		onReveal,
		onPlayAudio
	}: Props = $props();

	const displayPrompt = $derived(card.kanji?.trim() || card.hiragana);
	const typeLabel = $derived(
		card.type in kotobaTypeLabels ? kotobaTypeLabels[card.type as KotobaType] : card.type
	);
	const typeBadgeClass = $derived(
		card.type in kotobaTypeBadgeClasses ? kotobaTypeBadgeClasses[card.type as KotobaType] : ''
	);
	const hasExample = $derived(
		Boolean(card.example?.japanese?.trim() || card.example?.indonesian?.trim())
	);
	const showSeparateHiragana = $derived(
		Boolean(card.hiragana?.trim() && card.hiragana.trim() !== card.kanji?.trim())
	);
</script>

<Card.Root class="overflow-hidden" data-srs-card-type="vocabulary">
	<Card.Header
		class="flex flex-row flex-wrap items-center justify-between gap-2 border-b bg-muted/30 px-5 py-3.5"
	>
		<div class="flex flex-wrap items-center gap-2">
			<Badge variant="default" class="px-2.5 py-0.5 text-xs font-bold">{card.level}</Badge>
			<span class="text-xs font-medium text-muted-foreground">{card.topic_title}</span>
			{#if card.is_new}
				<Badge
					variant="outline"
					class="gap-1 border-sky-300 bg-sky-50 text-[11px] font-semibold text-sky-700 dark:border-sky-800 dark:bg-sky-950/40 dark:text-sky-300"
				>
					<Sparkles class="size-3" />
					Kata Baru
				</Badge>
			{/if}
		</div>

		{#if revealed && typeLabel}
			<Badge variant="outline" class={cn('text-[11px] font-medium', typeBadgeClass)}>
				{typeLabel}
			</Badge>
		{/if}
	</Card.Header>

	<Card.Content
		class="flex min-h-80 flex-col items-center justify-center px-6 py-10 text-center sm:min-h-92 sm:px-10"
	>
		{#if !revealed}
			<div class="flex w-full flex-col items-center gap-8">
				<div class="space-y-3">
					<p class="text-xs font-medium tracking-wider text-muted-foreground uppercase">
						Apa bacaan dan arti kata ini?
					</p>
					<h2
						class="text-5xl leading-tight font-bold tracking-tight text-foreground sm:text-6xl"
						lang="ja"
					>
						{displayPrompt}
					</h2>
				</div>

				<div class="flex flex-col items-center gap-2">
					<Button type="button" size="lg" onclick={onReveal} class="min-w-56 gap-2">
						<Eye class="size-4" />
						Tampilkan Jawaban
					</Button>
					<span class="hidden text-xs text-muted-foreground sm:inline">
						Tekan <kbd class="rounded border bg-muted px-1.5 py-0.5 font-mono text-[11px]">
							Space
						</kbd>
						atau
						<kbd class="rounded border bg-muted px-1.5 py-0.5 font-mono text-[11px]">Enter</kbd>
					</span>
				</div>
			</div>
		{:else}
			<div class="flex w-full max-w-2xl flex-col items-center gap-6">
				<!-- Kanji + Ruby Furigana -->
				<div class="flex flex-col items-center gap-2">
					<h2 class="text-4xl leading-snug font-bold text-foreground sm:text-5xl" lang="ja">
						{#if card.furigana && card.furigana.length > 0}
							{#each card.furigana as part, index (index)}
								{#if part.reading}
									<ruby>
										{part.text}
										<rp>(</rp>
										<rt
											class="mb-1 text-xs font-medium tracking-widest text-muted-foreground sm:text-sm"
										>
											{part.reading}
										</rt>
										<rp>)</rp>
									</ruby>
								{:else}
									{part.text}
								{/if}
							{/each}
						{:else}
							{displayPrompt}
						{/if}
					</h2>

					<div
						class="flex flex-wrap items-center justify-center gap-2 text-sm text-muted-foreground"
					>
						{#if showSeparateHiragana}
							<span class="font-medium text-foreground/80" lang="ja">{card.hiragana}</span>
							<span aria-hidden="true">·</span>
						{/if}
						<span>{card.romaji}</span>
					</div>
				</div>

				<!-- Translation -->
				<div class="space-y-1">
					<p class="text-2xl font-bold text-primary-ink sm:text-3xl">{card.translation}</p>
				</div>

				<!-- Audio Button -->
				<div class="flex flex-col items-center gap-1.5">
					<Button
						type="button"
						variant="outline"
						size="sm"
						onclick={onPlayAudio}
						aria-pressed={isPlayingAudio}
						class="gap-2"
					>
						{#if isPlayingAudio}
							<Square class="size-3.5 fill-current" />
							Hentikan Audio
						{:else}
							<Volume2 class="size-4" />
							Putar Audio
						{/if}
						<kbd
							class="ml-1 hidden rounded border bg-muted px-1.5 py-0.5 font-mono text-[10px] sm:inline"
						>
							R
						</kbd>
					</Button>
					{#if audioError}
						<p class="text-xs text-amber-700 dark:text-amber-300" role="status">{audioError}</p>
					{/if}
				</div>

				<!-- Example Sentence -->
				{#if hasExample}
					<div class="w-full rounded-xl border bg-primary/5 px-4 py-3.5 text-left">
						<p class="text-[11px] font-semibold tracking-wider text-muted-foreground uppercase">
							Contoh Kalimat
						</p>
						{#if card.example.japanese}
							<p
								class="mt-1 text-sm leading-relaxed font-medium text-foreground sm:text-base"
								lang="ja"
							>
								{card.example.japanese}
							</p>
						{/if}
						{#if card.example.indonesian}
							<p class="mt-0.5 text-xs leading-relaxed text-muted-foreground sm:text-sm">
								{card.example.indonesian}
							</p>
						{/if}
					</div>
				{/if}
			</div>
		{/if}
	</Card.Content>
</Card.Root>
