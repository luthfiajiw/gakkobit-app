<script lang="ts">
	import type { SrsSessionCard } from '../../domain/entities/srs.entity';
	import { resolveSrsCardItemType } from '../models/srs-card-dispatcher.model';
	import SrsGrammarCard from './srs-grammar-card.svelte';
	import SrsKanjiCard from './srs-kanji-card.svelte';
	import SrsVocabularyCard from './srs-vocabulary-card.svelte';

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

	const itemType = $derived(resolveSrsCardItemType(card));
</script>

{#if itemType === 'kanji'}
	<SrsKanjiCard {card} {revealed} {onReveal} />
{:else if itemType === 'grammar'}
	<SrsGrammarCard
		{card}
		{revealed}
		{isPlayingAudio}
		{audioError}
		{onReveal}
		{onPlayAudio}
	/>
{:else}
	<SrsVocabularyCard
		{card}
		{revealed}
		{isPlayingAudio}
		{audioError}
		{onReveal}
		{onPlayAudio}
	/>
{/if}
