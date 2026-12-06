import type { ReadingQuestion, ReadingToken } from '../../domain/entities/reading.entity';

export const DOKKAI_FURIGANA_STORAGE_KEY = 'gakkobit:dokkai:furigana';

export interface StorageLike {
	getItem(key: string): string | null;
	setItem(key: string, value: string): void;
}

export function loadFuriganaPreference(storage?: StorageLike | null): boolean {
	try {
		const target = storage ?? (typeof localStorage !== 'undefined' ? localStorage : null);
		if (!target) return true;
		const raw = target.getItem(DOKKAI_FURIGANA_STORAGE_KEY);
		if (raw === 'false' || raw === '0') return false;
		if (raw === 'true' || raw === '1') return true;
		return true;
	} catch {
		return true;
	}
}

export function saveFuriganaPreference(enabled: boolean, storage?: StorageLike | null): void {
	try {
		const target = storage ?? (typeof localStorage !== 'undefined' ? localStorage : null);
		target?.setItem(DOKKAI_FURIGANA_STORAGE_KEY, enabled ? 'true' : 'false');
	} catch {
		// Ignore storage quota / private mode failures.
	}
}

export function makeTokenKey(paragraphIndex: number, sentenceIndex: number, tokenIndex: number): string {
	return `${paragraphIndex}:${sentenceIndex}:${tokenIndex}`;
}

export function shouldShowTokenFurigana(
	token: Pick<ReadingToken, 'reading'>,
	globalEnabled: boolean,
	peekedKeys: ReadonlySet<string>,
	key: string
): boolean {
	if (!token.reading?.trim()) return false;
	return globalEnabled || peekedKeys.has(key);
}

export function isInteractiveReadingToken(token: ReadingToken): boolean {
	if (token.pos === '記号') return false;
	return Boolean(
		token.reading?.trim() ||
			token.gloss_id?.trim() ||
			token.vocabulary_id ||
			token.base?.trim()
	);
}

export interface ReadingQuestionGrade {
	questionId: string;
	selectedIndex: number | null;
	correctIndex: number;
	isCorrect: boolean;
}

export interface ReadingQuizGradeResult {
	total: number;
	answered: number;
	correct: number;
	percent: number;
	allAnswered: boolean;
	perQuestion: Record<string, ReadingQuestionGrade>;
}

export function gradeReadingQuiz(
	questions: readonly ReadingQuestion[],
	selectedByQuestionId: Readonly<Record<string, number>>
): ReadingQuizGradeResult {
	const total = questions.length;
	let answered = 0;
	let correct = 0;
	const perQuestion: Record<string, ReadingQuestionGrade> = {};

	for (const q of questions) {
		const selected =
			typeof selectedByQuestionId[q.id] === 'number' ? selectedByQuestionId[q.id] : null;
		if (selected !== null) answered += 1;
		const isCorrect = selected !== null && selected === q.correct_index;
		if (isCorrect) correct += 1;
		perQuestion[q.id] = {
			questionId: q.id,
			selectedIndex: selected,
			correctIndex: q.correct_index,
			isCorrect
		};
	}

	const percent = total > 0 ? Math.round((correct / total) * 100) : 100;
	return {
		total,
		answered,
		correct,
		percent,
		allAnswered: total > 0 && answered === total,
		perQuestion
	};
}
