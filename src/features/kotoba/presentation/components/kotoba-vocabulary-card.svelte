<script lang="ts">
	import { LoaderCircleIcon, MicIcon, SquareIcon, Volume2Icon } from '@lucide/svelte';
	import { Badge } from '$lib/components/ui/badge';
	import { Button } from '$lib/components/ui/button';
	import * as Card from '$lib/components/ui/card';
	import { resolveJapaneseSpeechText } from '$lib/japanese-speech';
	import { kotobaTypeLabels, type KotobaVocabulary } from '$features/kotoba/domain/entities/kotoba.entity';
	import { kotobaTypeBadgeClasses } from '../models/kotoba-vocabulary.model';
	import { cn } from '$lib/utils';

	let {
		vocabulary,
		number,
		isPlaying,
		isLoading = false,
		onPlay,
		isExamplePlaying = false,
		isExampleLoading = false,
		onPlayExample,
		onPracticeWord,
		onPracticeExample
	}: {
		vocabulary: KotobaVocabulary;
		number: number;
		isPlaying: boolean;
		isLoading?: boolean;
		onPlay: () => void;
		isExamplePlaying?: boolean;
		isExampleLoading?: boolean;
		onPlayExample?: () => void;
		onPracticeWord?: () => void;
		onPracticeExample?: () => void;
	} = $props();

	const hasSpeechText = $derived(Boolean(resolveJapaneseSpeechText(vocabulary)));
	const hasExampleText = $derived(Boolean(vocabulary.example.japanese.trim()));
	const isActive = $derived(isPlaying || isLoading);
	const isExampleActive = $derived(isExamplePlaying || isExampleLoading);
</script>

<Card.Root class="h-full gap-0 py-4" aria-labelledby={`word-${vocabulary.id}`}>
	<Card.Content
		class="grid grid-cols-[1.75rem_minmax(0,1fr)] gap-x-2 gap-y-4 px-3 sm:grid-cols-[2rem_minmax(0,1fr)] sm:gap-x-3 sm:px-4"
	>
		<span
			class="flex size-7 shrink-0 items-center justify-center rounded-full bg-primary/10 text-xs font-bold text-primary-ink"
			aria-label={`Kosakata ${number}`}
		>
			{number}
		</span>
		<div class="flex min-w-0 flex-col gap-4">
			<div class="flex items-start justify-between gap-3">
				<div class="flex min-w-0 flex-wrap items-end gap-x-6 gap-y-2">
					<h2
						id={`word-${vocabulary.id}`}
						class="text-3xl leading-snug font-bold whitespace-nowrap sm:text-4xl"
						lang="ja"
					>
						{#each vocabulary.furigana as part, index (index)}
							{#if part.reading}
								<ruby>
									{part.text}
									<rp>(</rp>
									<rt class="mb-1 text-xs font-medium tracking-widest sm:text-sm">
										{part.reading}
									</rt>
									<rp>)</rp>
								</ruby>
							{:else}
								{part.text}
							{/if}
						{/each}
					</h2>
					<div class="min-w-0 pb-0.5">
						<p class="text-sm text-muted-foreground">{vocabulary.romaji}</p>
						<p class="mt-0.5 text-base font-semibold text-primary-ink sm:text-lg">
							{vocabulary.translation}
						</p>
					</div>
				</div>
				<div
					class="flex shrink-0 flex-col-reverse items-end gap-2 sm:flex-row sm:items-center sm:gap-4"
				>
					<Badge
						variant="outline"
						class={cn(
							'text-[11px] font-medium whitespace-nowrap',
							kotobaTypeBadgeClasses[vocabulary.type]
						)}
					>
						{kotobaTypeLabels[vocabulary.type]}
					</Badge>
					<div class="flex items-center gap-1.5">
						{#if onPracticeWord}
							<Button
								type="button"
								variant="outline"
								size="icon"
								class="size-10"
								disabled={!hasSpeechText}
								aria-label={`Latih pelafalan kata ${vocabulary.romaji}`}
								title="Latih pelafalan kata"
								data-practice-kotoba-word={vocabulary.id}
								onclick={onPracticeWord}
							>
								<MicIcon class="size-4" aria-hidden="true" />
							</Button>
						{/if}
						<Button
							size="icon"
							class="size-10"
							disabled={!hasSpeechText}
							aria-label={isLoading
								? `Memuat pelafalan ${vocabulary.romaji}`
								: `${isPlaying ? 'Hentikan' : 'Dengarkan'} pelafalan ${vocabulary.romaji}`}
							aria-pressed={isActive}
							aria-busy={isLoading}
							onclick={onPlay}
						>
							{#if isLoading}
								<LoaderCircleIcon class="size-4 animate-spin" aria-hidden="true" />
							{:else if isPlaying}
								<SquareIcon class="size-4 fill-current" aria-hidden="true" />
							{:else}
								<Volume2Icon class="size-4" aria-hidden="true" />
							{/if}
						</Button>
					</div>
				</div>
			</div>
			<div class="flex items-start justify-between gap-2 rounded-xl bg-primary/5 px-3.5 py-2.5">
				<div class="min-w-0 flex-1">
					<p class="text-sm leading-relaxed sm:text-base" lang="ja">{vocabulary.example.japanese}</p>
					<p class="mt-0.5 text-xs leading-relaxed text-muted-foreground sm:text-sm">
						{vocabulary.example.indonesian}
					</p>
				</div>
				{#if hasExampleText && (onPracticeExample || onPlayExample)}
					<div class="flex shrink-0 items-center gap-1">
						{#if onPracticeExample}
							<Button
								type="button"
								variant="ghost"
								size="icon"
								class="size-8 shrink-0 text-muted-foreground hover:text-primary-ink"
								aria-label={`Latih pelafalan contoh kalimat ${vocabulary.romaji}`}
								title="Latih pelafalan contoh kalimat"
								data-practice-kotoba-example={vocabulary.id}
								onclick={onPracticeExample}
							>
								<MicIcon class="size-4" aria-hidden="true" />
							</Button>
						{/if}
						{#if onPlayExample}
							<Button
								type="button"
								variant="ghost"
								size="icon"
								class={cn(
									'size-8 shrink-0 text-muted-foreground hover:text-primary-ink',
									isExampleActive && 'text-primary-ink'
								)}
								aria-label={isExampleLoading
									? `Memuat pelafalan contoh kalimat ${vocabulary.romaji}`
									: `${isExamplePlaying ? 'Hentikan' : 'Dengarkan'} contoh kalimat ${vocabulary.romaji}`}
								title={isExampleLoading
									? 'Memuat pelafalan contoh kalimat'
									: isExamplePlaying
										? 'Hentikan contoh kalimat'
										: 'Dengarkan contoh kalimat'}
								aria-pressed={isExampleActive}
								isLoading={isExampleLoading}
								data-play-kotoba-example={vocabulary.id}
								onclick={onPlayExample}
							>
								{#if !isExampleLoading}
									{#if isExamplePlaying}
										<SquareIcon class="size-3.5 fill-current" aria-hidden="true" />
									{:else}
										<Volume2Icon class="size-4" aria-hidden="true" />
									{/if}
								{/if}
							</Button>
						{/if}
					</div>
				{/if}
			</div>
		</div>
	</Card.Content>
</Card.Root>
