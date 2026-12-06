import type {
	AdminKanjiDetail,
	KanjiManualExampleInput,
	UpdateKanjiPayload
} from '../../domain/entities/kanji.entity';

export interface KanjiAdminExampleDraft {
	word: string;
	reading: string;
	meaning_id: string;
}

export interface KanjiAdminEditorDraft {
	level: string;
	orderIndex: number;
	meaningsIdText: string;
	onyomiText: string;
	kunyomiText: string;
	radicalId: string;
	frequencyText: string;
	isPublished: boolean;
	version: number;
	manualExamples: KanjiAdminExampleDraft[];
}

export function parseCommaOrLineList(raw: string): string[] {
	const seen = new Set<string>();
	const out: string[] = [];
	for (const part of raw.split(/[,\n、・]+/)) {
		const trimmed = part.trim();
		if (!trimmed || seen.has(trimmed)) continue;
		seen.add(trimmed);
		out.push(trimmed);
	}
	return out;
}

export function createKanjiAdminEditorDraft(detail: AdminKanjiDetail): KanjiAdminEditorDraft {
	return {
		level: detail.level || '',
		orderIndex: detail.order_index,
		meaningsIdText: detail.meanings_id.join(', '),
		onyomiText: detail.onyomi.join(', '),
		kunyomiText: detail.kunyomi.join(', '),
		radicalId: detail.radical?.id ? String(detail.radical.id) : '',
		frequencyText: detail.frequency != null ? String(detail.frequency) : '',
		isPublished: detail.is_published,
		version: detail.version,
		manualExamples: detail.manual_examples.map((ex) => ({
			word: ex.word,
			reading: ex.reading,
			meaning_id: ex.meaning_id
		}))
	};
}

export function buildUpdateKanjiPayload(draft: KanjiAdminEditorDraft): UpdateKanjiPayload {
	const meaningsId = parseCommaOrLineList(draft.meaningsIdText);
	const onyomi = parseCommaOrLineList(draft.onyomiText);
	const kunyomi = parseCommaOrLineList(draft.kunyomiText);

	const rawRadicalId = String(draft.radicalId ?? '').trim();
	const rawFrequency = String(draft.frequencyText ?? '').trim();
	const radicalIdNum = rawRadicalId ? parseInt(rawRadicalId, 10) : NaN;
	const frequencyNum = rawFrequency ? parseInt(rawFrequency, 10) : NaN;

	const manualExamples: KanjiManualExampleInput[] = draft.manualExamples
		.filter((ex) => ex.word.trim() || ex.reading.trim() || ex.meaning_id.trim())
		.map((ex, index) => {
			const word = ex.word.trim();
			const reading = ex.reading.trim();
			const meaningId = ex.meaning_id.trim();
			return {
				word,
				reading,
				furigana: word
					? [{ text: word, ...(reading && reading !== word ? { reading } : {}) }]
					: [],
				meaning_id: meaningId,
				order_index: index + 1
			};
		});

	const payload: UpdateKanjiPayload = {
		level: draft.level.trim().toUpperCase(),
		order_index: Number.isFinite(draft.orderIndex) ? Math.max(0, Math.trunc(draft.orderIndex)) : 0,
		meanings_id: meaningsId,
		onyomi,
		kunyomi,
		is_published: draft.isPublished,
		version: draft.version,
		manual_examples: manualExamples
	};

	if (Number.isInteger(radicalIdNum) && radicalIdNum >= 1 && radicalIdNum <= 214) {
		payload.radical_id = radicalIdNum;
	}
	if (Number.isInteger(frequencyNum) && frequencyNum >= 1) {
		payload.frequency = frequencyNum;
	}

	return payload;
}
