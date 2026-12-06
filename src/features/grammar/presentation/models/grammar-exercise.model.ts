import type { GrammarExample } from '../../domain/entities/grammar.entity';

export interface GrammarChip {
	id: string;
	text: string;
	isDistractor: boolean;
}

export interface SentenceOrderQuestion {
	exampleId: string;
	indonesian: string;
	expectedTokens: string[];
	chips: GrammarChip[];
}

export interface JlptStarQuestion {
	exampleId: string;
	indonesian: string;
	prefixText: string;
	suffixText: string;
	expectedWindow: [string, string, string, string];
	starPosition: 0 | 1 | 2 | 3;
	chips: GrammarChip[];
}

export interface JlptStarEvaluation {
	allCorrect: boolean;
	starCorrect: boolean;
	expectedStarToken: string;
}

function hashSeed(input: string): number {
	let h = 2166136261;
	for (let i = 0; i < input.length; i++) {
		h ^= input.charCodeAt(i);
		h = Math.imul(h, 16777619);
	}
	return h >>> 0;
}

export function deterministicShuffle<T>(items: readonly T[], seedKey: string): T[] {
	const arr = [...items];
	let state = hashSeed(seedKey) || 1;
	for (let i = arr.length - 1; i > 0; i--) {
		state = (Math.imul(state, 1664525) + 1013904223) >>> 0;
		const j = state % (i + 1);
		[arr[i], arr[j]] = [arr[j], arr[i]];
	}
	return arr;
}

function shuffleAwayFromOrder<T>(
	items: readonly T[],
	seedKey: string,
	extractText: (item: T) => string
): T[] {
	if (items.length <= 1) return [...items];
	const originalTexts = items.map(extractText);
	const shuffled = deterministicShuffle(items, seedKey);
	const sameOrder = shuffled.every((item, index) => extractText(item) === originalTexts[index]);
	if (sameOrder && new Set(originalTexts).size > 1) {
		return [...shuffled.slice(1), shuffled[0]];
	}
	return shuffled;
}

export function canBuildSentenceOrderQuestion(example: Pick<GrammarExample, 'tokens'>): boolean {
	return Array.isArray(example.tokens) && example.tokens.length >= 2;
}

export function canBuildJlptStarQuestion(example: Pick<GrammarExample, 'tokens'>): boolean {
	return Array.isArray(example.tokens) && example.tokens.length >= 4;
}

export function buildSentenceOrderQuestion(
	example: GrammarExample,
	seedSuffix = ''
): SentenceOrderQuestion | null {
	if (!canBuildSentenceOrderQuestion(example)) return null;

	const tokenChips: GrammarChip[] = example.tokens.map((text, index) => ({
		id: `${example.id}-tok-${index}`,
		text,
		isDistractor: false
	}));
	const distractorChips: GrammarChip[] = (example.distractors ?? []).map((text, index) => ({
		id: `${example.id}-dist-${index}`,
		text,
		isDistractor: true
	}));

	const combined = [...tokenChips, ...distractorChips];
	const shuffled = shuffleAwayFromOrder(
		combined,
		`order:${example.id}:${seedSuffix}`,
		(chip) => chip.text
	);

	return {
		exampleId: example.id,
		indonesian: example.indonesian,
		expectedTokens: [...example.tokens],
		chips: shuffled
	};
}

export function buildSentenceOrderQuestions(
	examples: readonly GrammarExample[],
	seedSuffix = ''
): SentenceOrderQuestion[] {
	const out: SentenceOrderQuestion[] = [];
	for (const ex of examples) {
		const q = buildSentenceOrderQuestion(ex, seedSuffix);
		if (q) out.push(q);
	}
	return out;
}

export function evaluateSentenceOrderAnswer(
	selectedTexts: readonly string[],
	expectedTokens: readonly string[]
): boolean {
	if (selectedTexts.length !== expectedTokens.length) return false;
	return expectedTokens.every((token, index) => selectedTexts[index] === token);
}

export function buildJlptStarQuestion(
	example: GrammarExample,
	seedSuffix = ''
): JlptStarQuestion | null {
	if (!canBuildJlptStarQuestion(example)) return null;

	const tokens = example.tokens;
	const highlight = example.highlight_text?.trim() ?? '';

	let anchorIndex = Math.floor(tokens.length / 2);
	if (highlight) {
		const foundIdx = tokens.findIndex(
			(token) => token.includes(highlight) || highlight.includes(token)
		);
		if (foundIdx >= 0) {
			anchorIndex = foundIdx;
		}
	}

	const maxStart = tokens.length - 4;
	const windowStart = Math.max(0, Math.min(maxStart, anchorIndex - 2));
	const windowTokens = tokens.slice(windowStart, windowStart + 4) as [
		string,
		string,
		string,
		string
	];
	const starPosition = Math.max(0, Math.min(3, anchorIndex - windowStart)) as 0 | 1 | 2 | 3;

	const rawChips: GrammarChip[] = windowTokens.map((text, index) => ({
		id: `${example.id}-star-${index}`,
		text,
		isDistractor: false
	}));
	const chips = shuffleAwayFromOrder(
		rawChips,
		`star:${example.id}:${seedSuffix}`,
		(chip) => chip.text
	);

	return {
		exampleId: example.id,
		indonesian: example.indonesian,
		prefixText: tokens.slice(0, windowStart).join(''),
		suffixText: tokens.slice(windowStart + 4).join(''),
		expectedWindow: windowTokens,
		starPosition,
		chips
	};
}

export function buildJlptStarQuestions(
	examples: readonly GrammarExample[],
	seedSuffix = ''
): JlptStarQuestion[] {
	const out: JlptStarQuestion[] = [];
	for (const ex of examples) {
		const q = buildJlptStarQuestion(ex, seedSuffix);
		if (q) out.push(q);
	}
	return out;
}

export function evaluateJlptStarAnswer(
	placedTexts: readonly (string | null)[],
	expectedWindow: readonly [string, string, string, string],
	starPosition: 0 | 1 | 2 | 3
): JlptStarEvaluation {
	const expectedStarToken = expectedWindow[starPosition];
	const starCorrect = placedTexts[starPosition] === expectedStarToken;
	const allCorrect =
		placedTexts.length === 4 &&
		expectedWindow.every((token, index) => placedTexts[index] === token);

	return {
		allCorrect,
		starCorrect,
		expectedStarToken
	};
}
