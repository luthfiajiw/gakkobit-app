import type {
	AdminGrammarPointDetail,
	AdminGrammarTopic,
	GrammarExamplePayload,
	GrammarFuriganaSegment,
	GrammarPointPayload,
	GrammarTopicPayload
} from '../../domain/entities/grammar.entity';

export interface GrammarAdminTopicDraft {
	title: string;
	description: string;
	level: string;
	orderIndex: number;
	isPublished: boolean;
	version?: number;
}

export interface GrammarAdminExampleDraft {
	japanese: string;
	indonesian: string;
	highlightText: string;
	highlightStartText: string | number | null;
	highlightEndText: string | number | null;
	tokensText: string;
	distractorsText: string;
	furigana: GrammarFuriganaSegment[];
}

export interface GrammarAdminPointDraft {
	topicId: string;
	level: string;
	pattern: string;
	meaningShort: string;
	formulaRows: string[];
	explanationHtml: string;
	notesHtml: string;
	relatedPointIds: string[];
	orderIndex: number;
	isPublished: boolean;
	version?: number;
	examples: GrammarAdminExampleDraft[];
}

export function parsePipeOrCommaTokens(raw: string, dedup = false): string[] {
	const out: string[] = [];
	const seen = dedup ? new Set<string>() : null;
	for (const part of raw.split(/[|,\n]+/)) {
		const trimmed = part.trim();
		if (!trimmed) continue;
		if (seen) {
			if (seen.has(trimmed)) continue;
			seen.add(trimmed);
		}
		out.push(trimmed);
	}
	return out;
}

export function createGrammarTopicDraft(
	topic: AdminGrammarTopic | null,
	nextOrder = 1
): GrammarAdminTopicDraft {
	if (!topic) {
		return {
			title: '',
			description: '',
			level: 'N5',
			orderIndex: Math.max(1, nextOrder),
			isPublished: false
		};
	}
	return {
		title: topic.title,
		description: topic.description,
		level: topic.level,
		orderIndex: topic.order_index,
		isPublished: topic.is_published,
		version: topic.version
	};
}

export function buildGrammarTopicPayload(
	draft: GrammarAdminTopicDraft,
	isUpdate: boolean
): GrammarTopicPayload {
	const payload: GrammarTopicPayload = {
		title: draft.title.trim(),
		description: draft.description.trim(),
		level: draft.level.trim().toUpperCase(),
		order_index: Number.isFinite(draft.orderIndex) ? Math.max(1, Math.trunc(draft.orderIndex)) : 1,
		is_published: draft.isPublished
	};
	if (isUpdate && draft.version !== undefined) {
		payload.version = draft.version;
	}
	return payload;
}

export function emptyGrammarExampleDraft(): GrammarAdminExampleDraft {
	return {
		japanese: '',
		indonesian: '',
		highlightText: '',
		highlightStartText: '',
		highlightEndText: '',
		tokensText: '',
		distractorsText: '',
		furigana: []
	};
}

export function createGrammarPointDraft(
	point: AdminGrammarPointDetail | null,
	defaultTopicId = ''
): GrammarAdminPointDraft {
	if (!point) {
		return {
			topicId: defaultTopicId,
			level: '',
			pattern: '',
			meaningShort: '',
			formulaRows: [''],
			explanationHtml: '',
			notesHtml: '',
			relatedPointIds: [],
			orderIndex: 1,
			isPublished: false,
			examples: [emptyGrammarExampleDraft()]
		};
	}

	return {
		topicId: point.topic_id,
		level: point.level,
		pattern: point.pattern,
		meaningShort: point.meaning_short,
		formulaRows: point.formula.length > 0 ? [...point.formula] : [''],
		explanationHtml: point.explanation_html,
		notesHtml: point.notes_html,
		relatedPointIds: [...point.related_point_ids],
		orderIndex: point.order_index,
		isPublished: point.is_published,
		version: point.version,
		examples: point.examples.map((ex) => ({
			japanese: ex.japanese,
			indonesian: ex.indonesian,
			highlightText: ex.highlight_text,
			highlightStartText: ex.highlight_start !== null ? String(ex.highlight_start) : '',
			highlightEndText: ex.highlight_end !== null ? String(ex.highlight_end) : '',
			tokensText: ex.tokens.join(' | '),
			distractorsText: ex.distractors.join(' | '),
			furigana: ex.furigana.map((seg) => ({ ...seg }))
		}))
	};
}

export function buildGrammarPointPayload(
	draft: GrammarAdminPointDraft,
	isUpdate: boolean
): GrammarPointPayload {
	const examples: GrammarExamplePayload[] = draft.examples
		.filter((ex) => ex.japanese.trim() || ex.indonesian.trim())
		.map((ex, index) => {
			const japanese = ex.japanese.trim();
			const rawStart = String(ex.highlightStartText ?? '').trim();
			const rawEnd = String(ex.highlightEndText ?? '').trim();
			const startNum = rawStart ? parseInt(rawStart, 10) : NaN;
			const endNum = rawEnd ? parseInt(rawEnd, 10) : NaN;
			const highlightStart = Number.isInteger(startNum) ? startNum : null;
			const highlightEnd = Number.isInteger(endNum) ? endNum : null;

			const joinedExistingFurigana = ex.furigana.map((seg) => seg.text).join('');
			const furigana =
				ex.furigana.length > 0 && joinedExistingFurigana === japanese
					? ex.furigana
					: japanese
						? [{ text: japanese }]
						: [];

			return {
				japanese,
				furigana,
				indonesian: ex.indonesian.trim(),
				highlight_text: ex.highlightText.trim(),
				highlight_start: highlightStart,
				highlight_end: highlightEnd,
				tokens: parsePipeOrCommaTokens(ex.tokensText, false),
				distractors: parsePipeOrCommaTokens(ex.distractorsText, true),
				order_index: index + 1
			};
		});

	const payload: GrammarPointPayload = {
		topic_id: draft.topicId.trim(),
		level: draft.level.trim().toUpperCase(),
		pattern: draft.pattern.trim(),
		meaning_short: draft.meaningShort.trim(),
		formula: draft.formulaRows.map((row) => row.trim()).filter(Boolean),
		explanation_html: draft.explanationHtml,
		notes_html: draft.notesHtml,
		related_point_ids: [...new Set(draft.relatedPointIds.filter(Boolean))],
		order_index: Number.isFinite(draft.orderIndex) ? Math.max(1, Math.trunc(draft.orderIndex)) : 1,
		is_published: draft.isPublished,
		examples
	};

	if (isUpdate && draft.version !== undefined) {
		payload.version = draft.version;
	}

	return payload;
}
