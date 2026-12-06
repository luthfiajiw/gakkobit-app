import { describe, expect, it } from 'vitest';
import {
	buildGrammarPointPayload,
	buildGrammarTopicPayload,
	createGrammarPointDraft,
	createGrammarTopicDraft,
	parsePipeOrCommaTokens
} from './grammar-admin-editor.model';

describe('grammar-admin-editor.model', () => {
	it('preserves duplicates for tokens while deduplicating distractors', () => {
		expect(parsePipeOrCommaTokens('の | 本 | の | 中', false)).toEqual(['の', '本', 'の', '中']);
		expect(parsePipeOrCommaTokens('は | を | は', true)).toEqual(['は', 'を']);
	});

	it('builds topic payload with version only on update', () => {
		const createDraft = createGrammarTopicDraft(null, 3);
		createDraft.title = '  Izin  ';
		createDraft.level = 'n5';
		expect(buildGrammarTopicPayload(createDraft, false)).toEqual({
			title: 'Izin',
			description: '',
			level: 'N5',
			order_index: 3,
			is_published: false
		});

		const updateDraft = createGrammarTopicDraft(
			{
				id: 't-1',
				title: 'Izin',
				description: 'Desc',
				level: 'N5',
				level_id: 'l-1',
				order_index: 1,
				is_published: true,
				version: 4,
				point_count: 2,
				created_at: '2026-05-10T10:00:00Z',
				updated_at: '2026-05-10T10:00:00Z'
			},
			1
		);
		expect(buildGrammarTopicPayload(updateDraft, true).version).toBe(4);
	});

	it('builds point payload with formula rows, tokens, distractors, and highlight ranges', () => {
		const draft = createGrammarPointDraft(null, 't-1');
		draft.pattern = '〜てもいい';
		draft.meaningShort = 'Boleh';
		draft.formulaRows = ['KK bentuk て + もいい', '   '];
		draft.examples = [
			{
				japanese: 'ここで食べてもいいです。',
				indonesian: 'Boleh makan di sini.',
				highlightText: 'てもいい',
				highlightStartText: '5',
				highlightEndText: '9',
				tokensText: 'ここ | で | 食べて | も | いい | です',
				distractorsText: 'は | を | は',
				furigana: []
			}
		];

		const payload = buildGrammarPointPayload(draft, false);
		expect(payload.formula).toEqual(['KK bentuk て + もいい']);
		expect(payload.examples[0]).toEqual({
			japanese: 'ここで食べてもいいです。',
			furigana: [{ text: 'ここで食べてもいいです。' }],
			indonesian: 'Boleh makan di sini.',
			highlight_text: 'てもいい',
			highlight_start: 5,
			highlight_end: 9,
			tokens: ['ここ', 'で', '食べて', 'も', 'いい', 'です'],
			distractors: ['は', 'を'],
			order_index: 1
		});
	});

	it('handles numeric and null values coerced by Svelte bind:value on number inputs', () => {
		const draft = createGrammarPointDraft(null, 't-1');
		draft.pattern = '〜てもいい';
		draft.meaningShort = 'Boleh';
		draft.examples = [
			{
				japanese: 'ここで食べてもいいです。',
				indonesian: 'Boleh makan di sini.',
				highlightText: 'てもいい',
				highlightStartText: 5,
				highlightEndText: 9,
				tokensText: 'ここ | で',
				distractorsText: '',
				furigana: []
			},
			{
				japanese: '入ってもいいですか。',
				indonesian: 'Boleh masuk?',
				highlightText: 'てもいい',
				highlightStartText: null,
				highlightEndText: null,
				tokensText: '',
				distractorsText: '',
				furigana: []
			}
		];

		const payload = buildGrammarPointPayload(draft, false);
		expect(payload.examples[0].highlight_start).toBe(5);
		expect(payload.examples[0].highlight_end).toBe(9);
		expect(payload.examples[1].highlight_start).toBeNull();
		expect(payload.examples[1].highlight_end).toBeNull();
	});
});
