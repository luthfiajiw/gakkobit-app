import { describe, expect, it } from 'vitest';
import type { SrsSessionCard } from '../../domain/entities/srs.entity';
import {
	getSrsItemTypeLabel,
	resolveSrsCardItemType,
	resolveSrsCardSpeechText
} from './srs-card-dispatcher.model';

function makeCard(overrides: Partial<SrsSessionCard> = {}): SrsSessionCard {
	return {
		vocabulary_id: 'item-1',
		topic_id: 'source-1',
		topic_title: 'Sekolah',
		level: 'N5',
		is_new: false,
		state: 2,
		kanji: '学校',
		hiragana: 'がっこう',
		furigana: [{ text: '学校', reading: 'がっこう' }],
		romaji: 'gakkou',
		translation: 'sekolah',
		example: { japanese: '学校へ行きます。', indonesian: 'Pergi ke sekolah.' },
		type: 'noun',
		due_at: '2026-12-05T10:00:00Z',
		preview_intervals: {
			again: { label: '1 mnt', seconds: 60 },
			hard: { label: '6 mnt', seconds: 360 },
			good: { label: '1 hari', seconds: 86400 },
			easy: { label: '4 hari', seconds: 345600 }
		},
		...overrides
	};
}

describe('srs-card-dispatcher.model', () => {
	it('falls back to vocabulary when item_type is omitted or unknown', () => {
		expect(resolveSrsCardItemType(makeCard())).toBe('vocabulary');
		expect(resolveSrsCardItemType({ item_type: undefined })).toBe('vocabulary');
		expect(resolveSrsCardItemType(null)).toBe('vocabulary');
		expect(resolveSrsCardItemType({ item_type: 'unknown' as never })).toBe('vocabulary');
	});

	it('dispatches vocabulary, kanji, and grammar item types explicitly', () => {
		expect(resolveSrsCardItemType(makeCard({ item_type: 'vocabulary' }))).toBe('vocabulary');
		expect(resolveSrsCardItemType(makeCard({ item_type: 'kanji' }))).toBe('kanji');
		expect(resolveSrsCardItemType(makeCard({ item_type: 'grammar' }))).toBe('grammar');
	});

	it('returns localized labels for each item type', () => {
		expect(getSrsItemTypeLabel('vocabulary')).toBe('Kotoba');
		expect(getSrsItemTypeLabel('kanji')).toBe('Kanji');
		expect(getSrsItemTypeLabel('grammar')).toBe('Bunpou');
	});

	it('resolves speech text appropriately per item type', () => {
		expect(resolveSrsCardSpeechText(makeCard({ item_type: 'vocabulary' }))).toBe('がっこう');
		expect(
			resolveSrsCardSpeechText(
				makeCard({
					item_type: 'grammar',
					hiragana: '',
					kanji: '〜てもいい',
					example: { japanese: 'ここで食べてもいいですか。', indonesian: 'Boleh makan di sini?' }
				})
			)
		).toBe('ここで食べてもいいですか。');
		expect(
			resolveSrsCardSpeechText(
				makeCard({
					item_type: 'kanji',
					hiragana: '',
					kanji: '学',
					example: { japanese: '学校', indonesian: 'Sekolah' }
				})
			)
		).toBe('学');
	});
});
