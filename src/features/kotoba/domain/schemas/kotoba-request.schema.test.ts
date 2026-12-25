import { describe, expect, it } from 'vitest';
import { createKotobaTopicSchema } from './kotoba-request.schema';
import { kotobaTypes } from '$features/kotoba/domain/entities/kotoba.entity';

const word = {
	kanji: '学校',
	hiragana: 'がっこう',
	romaji: 'gakkou',
	translation: 'sekolah',
	furigana: [],
	example: { japanese: '学校へ行きます。', indonesian: 'Saya pergi ke sekolah.' }
};
const topic = (vocabulary: Record<string, unknown>[]) => ({
	title: 'Sekolah',
	description: 'Kosakata sekolah',
	level: 'N5',
	category: 'Dasar',
	order_index: 1,
	is_active: true,
	is_visible: true,
	cover_media_id: '11111111-1111-4111-8111-111111111111',
	vocabulary
});

describe('kotoba vocabulary type', () => {
	it.each(kotobaTypes)('accepts %s', (type) => {
		const parsed = createKotobaTopicSchema.parse(topic([{ ...word, type }]));
		expect(parsed.vocabulary[0].type).toBe(type);
	});

	it('defaults a missing type to other', () => {
		const parsed = createKotobaTopicSchema.parse(topic([word]));
		expect(parsed.vocabulary[0].type).toBe('other');
	});

	it.each(['Kata Benda', 'Lainnya', 'unknown'])('rejects legacy or unknown type %s', (type) => {
		expect(createKotobaTopicSchema.safeParse(topic([{ ...word, type }])).success).toBe(false);
	});

	it('rejects deprecated audio_media_id field on vocabulary items', () => {
		expect(
			createKotobaTopicSchema.safeParse(
				topic([{ ...word, audio_media_id: '22222222-2222-4222-8222-222222222222' }])
			).success
		).toBe(false);
	});
});
