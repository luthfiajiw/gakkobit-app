<script lang="ts">
	import { Badge } from '$lib/components/ui/badge/index.js';
	import { Button } from '$lib/components/ui/button/index.js';
	import * as Card from '$lib/components/ui/card/index.js';
	import KanjiWritingPractice from '$features/kanji/presentation/components/kanji-writing-practice.svelte';
	import type { SrsSessionCard } from '../../domain/entities/srs.entity';
	import { Eye, PenTool, Sparkles } from '@lucide/svelte';

	interface Props {
		card: SrsSessionCard;
		revealed: boolean;
		onReveal: () => void;
	}

	let { card, revealed, onReveal }: Props = $props();

	let showWritingPractice = $state(false);
	let lastCardId = '';

	const kanjiCard = $derived(card.kanji_card ?? null);
	const character = $derived(kanjiCard?.character?.trim() || card.kanji?.trim() || card.hiragana || '—');
	const level = $derived(kanjiCard?.level || card.level);
	const meanings = $derived(
		kanjiCard?.meanings_id && kanjiCard.meanings_id.length > 0
			? kanjiCard.meanings_id
			: card.translation
				? [card.translation]
				: []
	);
	const onyomi = $derived(kanjiCard?.onyomi ?? []);
	const kunyomi = $derived(kanjiCard?.kunyomi ?? []);
	const strokeCount = $derived(kanjiCard?.stroke_count ?? 0);
	const radical = $derived(kanjiCard?.radical ?? null);
	const strokeData = $derived(kanjiCard?.stroke_data ?? null);
	const examples = $derived(kanjiCard?.examples ?? []);
	const hasLegacyExample = $derived(
		examples.length === 0 &&
			Boolean(card.example?.japanese?.trim() || card.example?.indonesian?.trim())
	);

	$effect(() => {
		const id = card.item_id || card.vocabulary_id || character;
		if (id !== lastCardId) {
			lastCardId = id;
			showWritingPractice = false;
		}
	});
</script>

<Card.Root class="overflow-hidden" data-srs-card-type="kanji">
	<Card.Header
		class="flex flex-row flex-wrap items-center justify-between gap-2 border-b bg-muted/30 px-5 py-3.5"
	>
		<div class="flex flex-wrap items-center gap-2">
			{#if level}
				<Badge variant="default" class="px-2.5 py-0.5 text-xs font-bold">{level}</Badge>
			{/if}
			<Badge
				variant="outline"
				class="border-amber-200 bg-amber-50 text-[11px] font-semibold text-amber-800 dark:border-amber-900 dark:bg-amber-950/40 dark:text-amber-300"
			>
				Kanji
			</Badge>
			{#if strokeCount > 0}
				<span class="text-xs font-medium text-muted-foreground">{strokeCount} goresan</span>
			{/if}
			{#if card.topic_title}
				<span class="text-xs font-medium text-muted-foreground">{card.topic_title}</span>
			{/if}
			{#if card.is_new}
				<Badge
					variant="outline"
					class="gap-1 border-sky-300 bg-sky-50 text-[11px] font-semibold text-sky-700 dark:border-sky-800 dark:bg-sky-950/40 dark:text-sky-300"
				>
					<Sparkles class="size-3" />
					Kanji Baru
				</Badge>
			{/if}
		</div>

		{#if strokeData}
			<Button
				type="button"
				variant={showWritingPractice ? 'secondary' : 'outline'}
				size="sm"
				class="h-7 gap-1.5 px-2.5 text-xs"
				aria-pressed={showWritingPractice}
				onclick={() => (showWritingPractice = !showWritingPractice)}
			>
				<PenTool class="size-3.5" aria-hidden="true" />
				{showWritingPractice ? 'Tutup Latihan Tulis' : 'Latihan Tulis'}
			</Button>
		{/if}
	</Card.Header>

	<Card.Content
		class="flex min-h-80 flex-col items-center justify-center px-6 py-10 text-center sm:min-h-92 sm:px-10"
	>
		{#if !revealed}
			<div class="flex w-full max-w-xl flex-col items-center gap-8">
				<div class="space-y-3">
					<p class="text-xs font-medium tracking-wider text-muted-foreground uppercase">
						Apa arti dan bacaan kanji ini?
					</p>
					<h2
						class="text-6xl leading-tight font-bold tracking-tight text-foreground sm:text-7xl"
						lang="ja"
					>
						{character}
					</h2>
				</div>

				{#if showWritingPractice && strokeData}
					<div class="w-full rounded-xl border bg-muted/20 p-4 text-left">
						<p class="mb-2 text-center text-xs text-muted-foreground">
							Latihan menulis bersifat opsional dan tidak memengaruhi penilaian SRS Anda.
						</p>
						<KanjiWritingPractice {character} {strokeData} compact />
					</div>
				{/if}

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
				<div class="flex flex-col items-center gap-2">
					<h2 class="text-5xl leading-snug font-bold text-foreground sm:text-6xl" lang="ja">
						{character}
					</h2>
					{#if meanings.length > 0}
						<p class="text-2xl font-bold text-primary-ink sm:text-3xl">{meanings.join(', ')}</p>
					{/if}
				</div>

				<!-- Onyomi & Kunyomi -->
				{#if onyomi.length > 0 || kunyomi.length > 0}
					<div class="grid w-full grid-cols-1 gap-3 sm:grid-cols-2">
						<div class="rounded-xl border bg-muted/30 px-4 py-3 text-left">
							<p class="text-[11px] font-semibold tracking-wider text-muted-foreground uppercase">
								Onyomi (音読み)
							</p>
							<div class="mt-1.5 flex flex-wrap gap-1.5">
								{#if onyomi.length > 0}
									{#each onyomi as reading (reading)}
										<Badge variant="secondary" class="text-xs font-medium" lang="ja">
											{reading}
										</Badge>
									{/each}
								{:else}
									<span class="text-xs text-muted-foreground">—</span>
								{/if}
							</div>
						</div>

						<div class="rounded-xl border bg-muted/30 px-4 py-3 text-left">
							<p class="text-[11px] font-semibold tracking-wider text-muted-foreground uppercase">
								Kunyomi (訓読み)
							</p>
							<div class="mt-1.5 flex flex-wrap gap-1.5">
								{#if kunyomi.length > 0}
									{#each kunyomi as reading (reading)}
										<Badge variant="secondary" class="text-xs font-medium" lang="ja">
											{reading}
										</Badge>
									{/each}
								{:else}
									<span class="text-xs text-muted-foreground">—</span>
								{/if}
							</div>
						</div>
					</div>
				{:else if card.hiragana}
					<p class="text-sm font-medium text-muted-foreground" lang="ja">{card.hiragana}</p>
				{/if}

				{#if radical}
					<p class="text-xs text-muted-foreground">
						Radikal:
						<strong class="font-semibold text-foreground" lang="ja">{radical.character}</strong>
						{#if radical.name_id}
							({radical.name_id})
						{/if}
						· {radical.stroke_count} goresan
					</p>
				{/if}

				{#if showWritingPractice && strokeData}
					<div class="w-full rounded-xl border bg-muted/20 p-4 text-left">
						<p class="mb-2 text-center text-xs text-muted-foreground">
							Latihan menulis bersifat opsional dan tidak memengaruhi penilaian SRS Anda.
						</p>
						<KanjiWritingPractice {character} {strokeData} compact />
					</div>
				{/if}

				<!-- Examples -->
				{#if examples.length > 0}
					<div class="w-full rounded-xl border bg-primary/5 px-4 py-3.5 text-left">
						<p class="text-[11px] font-semibold tracking-wider text-muted-foreground uppercase">
							Contoh Kata
						</p>
						<ul class="mt-2 divide-y divide-border/50">
							{#each examples as example, index (index)}
								<li class="flex flex-wrap items-baseline justify-between gap-2 py-2 first:pt-0 last:pb-0">
									<div class="flex flex-wrap items-baseline gap-2">
										<span class="text-base font-semibold text-foreground" lang="ja">
											{#if example.furigana && example.furigana.length > 0}
												{#each example.furigana as seg, segIdx (segIdx)}
													{#if seg.reading}
														<ruby>
															{seg.text}<rp>(</rp><rt class="text-[10px] text-muted-foreground">{seg.reading}</rt><rp>)</rp>
														</ruby>
													{:else}
														{seg.text}
													{/if}
												{/each}
											{:else}
												{example.word}
											{/if}
										</span>
										{#if example.reading && example.reading !== example.word}
											<span class="text-xs text-muted-foreground" lang="ja">
												({example.reading})
											</span>
										{/if}
									</div>
									<span class="text-xs font-medium text-muted-foreground sm:text-sm">
										{example.meaning_id}
									</span>
								</li>
							{/each}
						</ul>
					</div>
				{:else if hasLegacyExample}
					<div class="w-full rounded-xl border bg-primary/5 px-4 py-3.5 text-left">
						<p class="text-[11px] font-semibold tracking-wider text-muted-foreground uppercase">
							Contoh Kata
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
