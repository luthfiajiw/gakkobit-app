import type {
	AdminReadingDetail,
	ReadingPayload,
	ReadingQuestionPayload,
	ReadingTokenOverride
} from '../../domain/entities/reading.entity';

export interface ReadingAdminQuestionDraft {
	promptText: string;
	options: string[];
	correctIndex: number;
	explanation: string;
}

export interface ReadingAdminEditorDraft {
	title: string;
	level: string;
	orderIndex: number;
	bodyRaw: string;
	originalBodyRaw: string;
	translations: string[];
	tokenOverrides: ReadingTokenOverride[];
	overridesModified: boolean;
	questions: ReadingAdminQuestionDraft[];
	isPublished: boolean;
	version?: number;
}

export function emptyReadingQuestionDraft(): ReadingAdminQuestionDraft {
	return {
		promptText: '',
		options: ['', ''],
		correctIndex: 0,
		explanation: ''
	};
}

export function createReadingAdminDraft(
	detail: AdminReadingDetail | null,
	nextOrder = 1
): ReadingAdminEditorDraft {
	if (!detail) {
		return {
			title: '',
			level: 'N5',
			orderIndex: Math.max(1, nextOrder),
			bodyRaw: '',
			originalBodyRaw: '',
			translations: [''],
			tokenOverrides: [],
			overridesModified: false,
			questions: [],
			isPublished: false
		};
	}

	return {
		title: detail.title,
		level: detail.level,
		orderIndex: detail.order_index,
		bodyRaw: detail.body_raw,
		originalBodyRaw: detail.body_raw,
		translations: [...detail.translations],
		tokenOverrides: detail.token_overrides.map((ov) => ({ ...ov })),
		overridesModified: false,
		questions: detail.questions.map((q) => ({
			promptText: q.prompt_text,
			options: q.options.map((opt) => opt.label),
			correctIndex: q.correct_index,
			explanation: q.explanation
		})),
		isPublished: detail.is_published,
		version: detail.version
	};
}

export function upsertTokenOverride(
	overrides: readonly ReadingTokenOverride[],
	target: { paragraph: number; sentence: number; token: number },
	values: { reading?: string; gloss_id?: string }
): ReadingTokenOverride[] {
	const filtered = overrides.filter(
		(ov) =>
			!(
				ov.paragraph === target.paragraph &&
				ov.sentence === target.sentence &&
				ov.token === target.token
			)
	);
	const next: ReadingTokenOverride = {
		paragraph: target.paragraph,
		sentence: target.sentence,
		token: target.token
	};
	if (values.reading !== undefined) next.reading = values.reading.trim();
	if (values.gloss_id !== undefined) next.gloss_id = values.gloss_id.trim();
	if (next.reading === undefined && next.gloss_id === undefined) {
		return filtered;
	}
	return [...filtered, next];
}

export function removeTokenOverride(
	overrides: readonly ReadingTokenOverride[],
	target: { paragraph: number; sentence: number; token: number }
): ReadingTokenOverride[] {
	return overrides.filter(
		(ov) =>
			!(
				ov.paragraph === target.paragraph &&
				ov.sentence === target.sentence &&
				ov.token === target.token
			)
	);
}

export function alignTranslationsToParagraphs(
	translations: readonly string[],
	paragraphCount: number
): string[] {
	const count = Math.max(0, paragraphCount);
	const out: string[] = [];
	for (let i = 0; i < count; i++) {
		out.push(translations[i] ?? '');
	}
	return out;
}

export function buildReadingPayload(
	draft: ReadingAdminEditorDraft,
	isUpdate: boolean
): ReadingPayload {
	const questions: ReadingQuestionPayload[] = draft.questions
		.filter((q) => q.promptText.trim() || q.options.some((opt) => opt.trim()))
		.map((q, index) => {
			const cleanedOptions = q.options.map((label) => ({ label: label.trim() }));
			return {
				prompt_text: q.promptText.trim(),
				options: cleanedOptions,
				correct_index: Math.max(0, Math.min(Math.max(0, cleanedOptions.length - 1), q.correctIndex)),
				explanation: q.explanation.trim(),
				order_index: index + 1
			};
		});

	const trimmedBody = draft.bodyRaw.trim();
	const bodyUnchanged = isUpdate && trimmedBody === draft.originalBodyRaw.trim();

	const payload: ReadingPayload = {
		title: draft.title.trim(),
		level: draft.level.trim().toUpperCase(),
		order_index: Number.isFinite(draft.orderIndex) ? Math.max(1, Math.trunc(draft.orderIndex)) : 1,
		body_raw: trimmedBody,
		translations: draft.translations.map((t) => t.trim()),
		questions,
		is_published: draft.isPublished
	};

	if (!bodyUnchanged || draft.overridesModified) {
		payload.token_overrides = draft.tokenOverrides.map((ov) => ({ ...ov }));
	}

	if (isUpdate && draft.version !== undefined) {
		payload.version = draft.version;
	}

	return payload;
}
