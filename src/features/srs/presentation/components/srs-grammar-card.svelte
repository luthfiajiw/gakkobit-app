<script lang="ts">
	import { Badge } from '$lib/components/ui/badge/index.js';
	import { Button } from '$lib/components/ui/button/index.js';
	import * as Card from '$lib/components/ui/card/index.js';
	import type { SrsSessionCard } from '../../domain/entities/srs.entity';
	import { Eye, Sparkles, Square, Volume2 } from '@lucide/svelte';

	interface Props {
		card: SrsSessionCard;
		revealed: boolean;
		isPlayingAudio?: boolean;
		audioError?: string | null;
		onReveal: () => void;
		onPlayAudio?: () => void;
	}

	let {
		card,
		revealed,
		isPlayingAudio = false,
		audioError = null,
		onReveal,
		onPlayAudio
	}: Props = $props();

	const grammarCard = $derived(card.grammar_card ?? null);
	const level = $derived(grammarCard?.level || card.level);
	const topicTitle = $derived(grammarCard?.topic_title || card.topic_title);
	const pattern = $derived(grammarCard?.pattern?.trim() || card.kanji?.trim() || card.hiragana || '—');
	const meaningShort = $derived(grammarCard?.meaning_short?.trim() || card.translation || '');
	const formula = $derived(grammarCard?.formula ?? []);
	const clozeSentence = $derived(
		grammarCard?.cloze_sentence?.trim() ||
			grammarCard?.example_japanese?.trim() ||
			card.example?.japanese?.trim() ||
			pattern
	);
	const exampleJapanese = $derived(
		grammarCard?.example_japanese?.trim() || card.example?.japanese?.trim() || ''
	);
	const exampleFurigana = $derived(grammarCard?.example_furigana ?? []);
	const exampleIndonesian = $derived(
		grammarCard?.example_indonesian?.trim() || card.example?.indonesian?.trim() || ''
	);

	const CLOZE_MARKER = '（　　　）';
	const clozeParts = $derived(clozeSentence.split(CLOZE_MARKER));
</script>

<Card.Root class="overflow-hidden" data-srs-card-type="grammar">
	<Card.Header
		class="flex flex-row flex-wrap items-center justify-between gap-2 border-b bg-muted/30 px-5 py-3.5"
	>
		<div class="flex flex-wrap items-center gap-2">
			{#if level}
				<Badge variant="default" class="px-2.5 py-0.5 text-xs font-bold">{level}</Badge>
			{/if}
			<Badge
				variant="outline"
				class="border-sky-200 bg-sky-50 text-[11px] font-semibold text-sky-800 dark:border-sky-900 dark:bg-sky-950/40 dark:text-sky-300"
			>
				Bunpou
			</Badge>
			{#if topicTitle}
				<span class="text-xs font-medium text-muted-foreground">{topicTitle}</span>
			{/if}
			{#if card.is_new}
				<Badge
					variant="outline"
					class="gap-1 border-sky-300 bg-sky-50 text-[11px] font-semibold text-sky-700 dark:border-sky-800 dark:bg-sky-950/40 dark:text-sky-300"
				>
					<Sparkles class="size-3" />
					Pola Baru
				</Badge>
			{/if}
		</div>
	</Card.Header>

	<Card.Content
		class="flex min-h-80 flex-col items-center justify-center px-6 py-10 text-center sm:min-h-92 sm:px-10"
	>
		{#if !revealed}
			<div class="flex w-full max-w-2xl flex-col items-center gap-8">
				<div class="space-y-3">
					<p class="text-xs font-medium tracking-wider text-muted-foreground uppercase">
						Lengkapi pola tata bahasa pada kalimat berikut
					</p>
					<h2
						class="text-2xl leading-relaxed font-bold tracking-tight text-foreground sm:text-3xl"
						lang="ja"
						data-grammar-cloze
					>
						{#each clozeParts as part, index (index)}
							{part}{#if index < clozeParts.length - 1}<span
									aria-label="bagian kosong"
									class="mx-1 inline-block min-w-16 rounded-lg border-2 border-dashed border-primary/60 bg-primary/10 px-3 py-0.5 text-primary-ink"
								>
									&nbsp;
								</span>{/if}
						{/each}
					</h2>
					{#if exampleIndonesian}
						<p class="text-sm text-muted-foreground sm:text-base">{exampleIndonesian}</p>
					{/if}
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
				<div class="space-y-2">
					<h2 class="text-3xl leading-snug font-bold text-foreground sm:text-4xl" lang="ja">
						{pattern}
					</h2>
					{#if meaningShort}
						<p class="text-xl font-bold text-primary-ink sm:text-2xl">{meaningShort}</p>
					{/if}
				</div>

				{#if formula.length > 0}
					<div class="w-full rounded-xl border bg-muted/35 px-4 py-3 text-left">
						<p class="text-[11px] font-semibold tracking-wider text-muted-foreground uppercase">
							Rumus Koneksi
						</p>
						<ul class="mt-1.5 space-y-1 text-sm font-medium text-foreground">
							{#each formula as row, idx (idx)}
								<li class="flex items-center gap-2">
									<span class="size-1.5 shrink-0 rounded-full bg-primary"></span>
									<span>{row}</span>
								</li>
							{/each}
						</ul>
					</div>
				{/if}

				{#if exampleJapanese && onPlayAudio}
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
								Putar Contoh Kalimat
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
				{/if}

				{#if exampleJapanese || exampleIndonesian}
					<div class="w-full rounded-xl border bg-primary/5 px-4 py-3.5 text-left">
						<p class="text-[11px] font-semibold tracking-wider text-muted-foreground uppercase">
							Contoh Kalimat
						</p>
						{#if exampleJapanese}
							<p
								class="mt-1.5 text-base leading-relaxed font-medium text-foreground sm:text-lg"
								lang="ja"
							>
								{#if exampleFurigana.length > 0}
									{#each exampleFurigana as seg, segIdx (segIdx)}
										{#if seg.reading}
											<ruby>
												{seg.text}<rp>(</rp><rt class="text-[10px] text-muted-foreground">{seg.reading}</rt><rp>)</rp>
											</ruby>
										{:else}
											{seg.text}
										{/if}
									{/each}
								{:else}
									{exampleJapanese}
								{/if}
							</p>
						{/if}
						{#if exampleIndonesian}
							<p class="mt-1 text-xs leading-relaxed text-muted-foreground sm:text-sm">
								{exampleIndonesian}
							</p>
						{/if}
					</div>
				{/if}
			</div>
		{/if}
	</Card.Content>
</Card.Root>
