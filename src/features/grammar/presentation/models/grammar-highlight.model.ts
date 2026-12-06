import type { GrammarFuriganaSegment } from '../../domain/entities/grammar.entity';

export interface HighlightTextChunk {
	text: string;
	highlighted: boolean;
}

export interface HighlightedFuriganaSegment {
	text: string;
	reading?: string;
	highlighted: boolean;
}

export function resolveHighlightRange(
	japanese: string,
	highlightStart?: number | null,
	highlightEnd?: number | null,
	highlightText?: string
): { start: number; end: number } | null {
	const runes = Array.from(japanese);
	if (
		typeof highlightStart === 'number' &&
		typeof highlightEnd === 'number' &&
		highlightStart >= 0 &&
		highlightEnd > highlightStart &&
		highlightEnd <= runes.length
	) {
		return { start: highlightStart, end: highlightEnd };
	}

	const needle = highlightText?.trim();
	if (!needle) return null;

	const needleRunes = Array.from(needle);
	if (needleRunes.length === 0 || needleRunes.length > runes.length) return null;

	for (let i = 0; i <= runes.length - needleRunes.length; i++) {
		let matched = true;
		for (let j = 0; j < needleRunes.length; j++) {
			if (runes[i + j] !== needleRunes[j]) {
				matched = false;
				break;
			}
		}
		if (matched) {
			return { start: i, end: i + needleRunes.length };
		}
	}

	return null;
}

export function splitHighlightedJapanese(
	japanese: string,
	highlightStart?: number | null,
	highlightEnd?: number | null,
	highlightText?: string
): HighlightTextChunk[] {
	if (!japanese) return [];
	const range = resolveHighlightRange(japanese, highlightStart, highlightEnd, highlightText);
	if (!range) return [{ text: japanese, highlighted: false }];

	const runes = Array.from(japanese);
	const chunks: HighlightTextChunk[] = [];
	if (range.start > 0) {
		chunks.push({ text: runes.slice(0, range.start).join(''), highlighted: false });
	}
	chunks.push({ text: runes.slice(range.start, range.end).join(''), highlighted: true });
	if (range.end < runes.length) {
		chunks.push({ text: runes.slice(range.end).join(''), highlighted: false });
	}
	return chunks;
}

export function annotateFuriganaHighlights(
	japanese: string,
	furigana: readonly GrammarFuriganaSegment[],
	highlightStart?: number | null,
	highlightEnd?: number | null,
	highlightText?: string
): HighlightedFuriganaSegment[] {
	const range = resolveHighlightRange(japanese, highlightStart, highlightEnd, highlightText);
	const sourceSegments: readonly GrammarFuriganaSegment[] =
		furigana.length > 0 ? furigana : japanese ? [{ text: japanese }] : [];

	if (!range) {
		return sourceSegments.map((seg) => ({
			text: seg.text,
			reading: seg.reading,
			highlighted: false
		}));
	}

	const result: HighlightedFuriganaSegment[] = [];
	let cursor = 0;

	for (const seg of sourceSegments) {
		const segRunes = Array.from(seg.text);
		const segStart = cursor;
		const segEnd = cursor + segRunes.length;
		cursor = segEnd;

		if (segEnd <= range.start || segStart >= range.end) {
			result.push({ text: seg.text, reading: seg.reading, highlighted: false });
			continue;
		}

		if (seg.reading || (segStart >= range.start && segEnd <= range.end)) {
			// Keep ruby segments intact so reading stays aligned above its kanji.
			result.push({ text: seg.text, reading: seg.reading, highlighted: true });
			continue;
		}

		const localStart = Math.max(0, range.start - segStart);
		const localEnd = Math.min(segRunes.length, range.end - segStart);
		if (localStart > 0) {
			result.push({ text: segRunes.slice(0, localStart).join(''), highlighted: false });
		}
		result.push({ text: segRunes.slice(localStart, localEnd).join(''), highlighted: true });
		if (localEnd < segRunes.length) {
			result.push({ text: segRunes.slice(localEnd).join(''), highlighted: false });
		}
	}

	return result;
}
