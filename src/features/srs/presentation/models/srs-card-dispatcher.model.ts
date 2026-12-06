import { resolveJapaneseSpeechText } from '$lib/japanese-speech';
import type { SrsItemType, SrsSessionCard } from '../../domain/entities/srs.entity';

export const DEFAULT_SRS_ITEM_TYPE: SrsItemType = 'vocabulary';

export function resolveSrsCardItemType(
	card: Pick<SrsSessionCard, 'item_type'> | null | undefined
): SrsItemType {
	if (card?.item_type === 'kanji' || card?.item_type === 'grammar') {
		return card.item_type;
	}
	return DEFAULT_SRS_ITEM_TYPE;
}

export function getSrsItemTypeLabel(itemType: SrsItemType): string {
	switch (itemType) {
		case 'kanji':
			return 'Kanji';
		case 'grammar':
			return 'Bunpou';
		case 'vocabulary':
		default:
			return 'Kotoba';
	}
}

export function resolveSrsCardSpeechText(card: SrsSessionCard): string {
	const itemType = resolveSrsCardItemType(card);
	switch (itemType) {
		case 'grammar':
			return (
				card.grammar_card?.example_japanese?.trim() ||
				card.example?.japanese?.trim() ||
				resolveJapaneseSpeechText(card)
			);
		case 'kanji':
			return (
				card.kanji_card?.examples?.[0]?.reading?.trim() ||
				card.kanji_card?.kunyomi?.[0]?.trim() ||
				card.kanji_card?.onyomi?.[0]?.trim() ||
				card.kanji_card?.character?.trim() ||
				resolveJapaneseSpeechText(card) ||
				card.example?.japanese?.trim() ||
				''
			);
		case 'vocabulary':
		default:
			return resolveJapaneseSpeechText(card);
	}
}
