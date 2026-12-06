import { describe, expect, it } from 'vitest';
import type { GrammarExample } from '../../domain/entities/grammar.entity';
import {
	buildJlptStarQuestion,
	buildSentenceOrderQuestion,
	canBuildJlptStarQuestion,
	evaluateJlptStarAnswer,
	evaluateSentenceOrderAnswer
} from './grammar-exercise.model';

function makeExample(overrides: Partial<GrammarExample> = {}): GrammarExample {
	return {
		id: 'ex-1',
		japanese: 'ここで食べてもいいです。',
		furigana: [{ text: 'ここで食べてもいいです。' }],
		indonesian: 'Boleh makan di sini.',
		highlight_text: 'てもいい',
		highlight_start: 5,
		highlight_end: 9,
		tokens: ['ここ', 'で', '食べて', 'も', 'いい', 'です'],
		distractors: ['は', 'を'],
		order_index: 1,
		...overrides
	};
}

describe('grammar-exercise.model', () => {
	it('builds sentence-order exercise preserving duplicate tokens and including distractors', () => {
		const ex = makeExample({
			tokens: ['の', '本', 'の', '中'],
			distractors: ['を']
		});
		const question = buildSentenceOrderQuestion(ex, '0');
		expect(question).not.toBeNull();
		expect(question?.expectedTokens).toEqual(['の', '本', 'の', '中']);
		expect(question?.chips).toHaveLength(5);
		expect(question?.chips.filter((c) => c.text === 'の')).toHaveLength(2);
		expect(question?.chips.filter((c) => c.isDistractor)).toHaveLength(1);

		expect(evaluateSentenceOrderAnswer(['の', '本', 'の', '中'], question!.expectedTokens)).toBe(
			true
		);
		expect(evaluateSentenceOrderAnswer(['本', 'の', 'の', '中'], question!.expectedTokens)).toBe(
			false
		);
	});

	it('only builds JLPT star question when example has at least 4 tokens', () => {
		expect(canBuildJlptStarQuestion(makeExample({ tokens: ['a', 'b', 'c'] }))).toBe(false);
		expect(buildJlptStarQuestion(makeExample({ tokens: ['a', 'b', 'c'] }))).toBeNull();

		const starQ = buildJlptStarQuestion(makeExample(), '0');
		expect(starQ).not.toBeNull();
		expect(starQ?.expectedWindow).toHaveLength(4);
		expect(starQ?.chips).toHaveLength(4);
		expect(starQ!.starPosition).toBeGreaterThanOrEqual(0);
		expect(starQ!.starPosition).toBeLessThanOrEqual(3);

		const reconstructed = `${starQ!.prefixText}${starQ!.expectedWindow.join('')}${starQ!.suffixText}`;
		expect(reconstructed).toBe('ここで食べてもいいです');

		const correctEval = evaluateJlptStarAnswer(
			starQ!.expectedWindow,
			starQ!.expectedWindow,
			starQ!.starPosition
		);
		expect(correctEval.allCorrect).toBe(true);
		expect(correctEval.starCorrect).toBe(true);

		const wrongEval = evaluateJlptStarAnswer(
			[...starQ!.expectedWindow].reverse(),
			starQ!.expectedWindow,
			starQ!.starPosition
		);
		expect(wrongEval.allCorrect).toBe(false);
	});
});
