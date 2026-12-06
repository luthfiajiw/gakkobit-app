import {
	getListeningItemTypeMeta,
	LISTENING_DEFAULT_VOICE,
	LISTENING_MAX_PAUSE_MS,
	ListeningApiError,
	type AdminListeningSetDetail,
	type ListeningFurigana,
	type ListeningItemInput,
	type ListeningItemType,
	type ListeningLevel,
	type ListeningOptionInput,
	type ListeningQuestionPosition,
	type ListeningScriptTurn,
	type ListeningSetPayload
} from '../../domain/entities/listening.entity';

export interface ListeningScriptTurnDraft {
	localKey: string;
	speaker: string;
	voice: string;
	text: string;
	pauseMs: string;
	furiganaJson: string;
}

export interface ListeningOptionDraft {
	localKey: string;
	label: string;
	imageMediaId: string;
	imageUrl: string;
	scriptText: string;
	voice: string;
	audioUrl: string;
}

export interface ListeningItemDraft {
	localKey: string;
	id?: string;
	itemType: ListeningItemType;
	promptText: string;
	questionPosition: ListeningQuestionPosition;
	situationImageMediaId: string;
	situationImageUrl: string;
	audioUrl: string;
	scriptHash: string;
	script: ListeningScriptTurnDraft[];
	options: ListeningOptionDraft[];
	correctIndex: number;
	explanationHtml: string;
}

export interface ListeningSetEditorDraft {
	title: string;
	description: string;
	level: ListeningLevel;
	itemType: ListeningItemType;
	orderIndex: string;
	isPublished: boolean;
	version: number;
	items: ListeningItemDraft[];
}

export interface BuildListeningSetPayloadResult {
	payload?: ListeningSetPayload;
	fieldErrors: Record<string, string>;
}

let keySeq = 0;
function nextLocalKey(prefix: string): string {
	keySeq += 1;
	return `${prefix}-${keySeq}`;
}

function coerceString(value: unknown): string {
	return String(value ?? '').trim();
}

export function createEmptyScriptTurn(
	voice = LISTENING_DEFAULT_VOICE,
	speaker = 'Narator'
): ListeningScriptTurnDraft {
	return {
		localKey: nextLocalKey('turn'),
		speaker,
		voice,
		text: '',
		pauseMs: '400',
		furiganaJson: ''
	};
}

export function createEmptyOption(voice = LISTENING_DEFAULT_VOICE): ListeningOptionDraft {
	return {
		localKey: nextLocalKey('opt'),
		label: '',
		imageMediaId: '',
		imageUrl: '',
		scriptText: '',
		voice,
		audioUrl: ''
	};
}

export function createEmptyListeningItem(
	itemType: ListeningItemType = 'kadai',
	voice = LISTENING_DEFAULT_VOICE
): ListeningItemDraft {
	const meta = getListeningItemTypeMeta(itemType);
	return {
		localKey: nextLocalKey('item'),
		itemType,
		promptText: '',
		questionPosition: meta.defaultQuestionPosition,
		situationImageMediaId: '',
		situationImageUrl: '',
		audioUrl: '',
		scriptHash: '',
		script: [createEmptyScriptTurn(voice, 'Narator')],
		options: [
			createEmptyOption(voice),
			createEmptyOption(voice),
			createEmptyOption(voice),
			createEmptyOption(voice)
		],
		correctIndex: 0,
		explanationHtml: ''
	};
}

export function listeningDetailToDraft(
	detail: AdminListeningSetDetail | null,
	nextOrder = 1,
	defaultVoice = LISTENING_DEFAULT_VOICE
): ListeningSetEditorDraft {
	if (!detail) {
		return {
			title: '',
			description: '',
			level: 'N5',
			itemType: 'kadai',
			orderIndex: String(Math.max(1, nextOrder)),
			isPublished: false,
			version: 0,
			items: [createEmptyListeningItem('kadai', defaultVoice)]
		};
	}

	return {
		title: detail.title ?? '',
		description: detail.description ?? '',
		level: detail.level ?? 'N5',
		itemType: detail.item_type ?? 'kadai',
		orderIndex: String(detail.order_index || 1),
		isPublished: Boolean(detail.is_published),
		version: detail.version ?? 1,
		items: (detail.items ?? []).map((item) => ({
			localKey: nextLocalKey('item'),
			id: item.id,
			itemType: item.item_type ?? detail.item_type ?? 'kadai',
			promptText: item.prompt_text ?? '',
			questionPosition: item.question_position ?? 'after',
			situationImageMediaId: item.situation_image_media_id ?? '',
			situationImageUrl: item.situation_image_url ?? '',
			audioUrl: item.audio_url ?? '',
			scriptHash: item.script_hash ?? '',
			script:
				item.script && item.script.length > 0
					? item.script.map((turn) => ({
							localKey: nextLocalKey('turn'),
							speaker: turn.speaker ?? 'Narator',
							voice: turn.voice || defaultVoice,
							text: turn.text ?? '',
							pauseMs: String(turn.pause_ms ?? 0),
							furiganaJson:
								turn.furigana && turn.furigana.length > 0 ? JSON.stringify(turn.furigana) : ''
						}))
					: [createEmptyScriptTurn(defaultVoice, 'Narator')],
			options:
				item.options && item.options.length > 0
					? item.options.map((opt) => ({
							localKey: nextLocalKey('opt'),
							label: opt.label ?? '',
							imageMediaId: opt.image_media_id ?? '',
							imageUrl: opt.image_url ?? '',
							scriptText: opt.script_text ?? '',
							voice: opt.voice || defaultVoice,
							audioUrl: opt.audio_url ?? ''
						}))
					: [createEmptyOption(defaultVoice), createEmptyOption(defaultVoice)],
			correctIndex: typeof item.correct_index === 'number' ? item.correct_index : 0,
			explanationHtml: item.explanation_html ?? ''
		}))
	};
}

function parseFuriganaJson(raw: string): { value?: ListeningFurigana[]; error?: string } {
	const trimmed = coerceString(raw);
	if (!trimmed) return { value: [] };
	try {
		const parsed: unknown = JSON.parse(trimmed);
		if (!Array.isArray(parsed)) {
			return { error: 'Furigana harus berupa array JSON, contoh: [{"text":"日本語","reading":"にほんご"}].' };
		}
		const result: ListeningFurigana[] = [];
		for (const entry of parsed) {
			if (!entry || typeof entry !== 'object' || typeof (entry as { text?: unknown }).text !== 'string') {
				return { error: 'Setiap elemen furigana wajib memiliki field "text" berupa string.' };
			}
			const item: ListeningFurigana = { text: (entry as { text: string }).text };
			const reading = (entry as { reading?: unknown }).reading;
			if (typeof reading === 'string' && reading.trim() !== '') {
				item.reading = reading;
			}
			result.push(item);
		}
		return { value: result };
	} catch {
		return { error: 'Format JSON furigana tidak valid.' };
	}
}

export function buildListeningSetPayload(
	draft: ListeningSetEditorDraft,
	isUpdate: boolean
): BuildListeningSetPayloadResult {
	const fieldErrors: Record<string, string> = {};

	const title = coerceString(draft.title);
	const description = coerceString(draft.description);
	const orderRaw = coerceString(draft.orderIndex);
	const orderIndex = Number.parseInt(orderRaw, 10);

	if (!title || title.length > 160) {
		fieldErrors.title = 'Judul set choukai wajib diisi, maksimal 160 karakter.';
	}
	if (description.length > 500) {
		fieldErrors.description = 'Deskripsi maksimal 500 karakter.';
	}
	if (!Number.isInteger(orderIndex) || orderIndex < 1 || orderIndex > 2147483647) {
		fieldErrors.order_index = 'Urutan harus bilangan bulat minimal 1.';
	}
	if (isUpdate && (!Number.isInteger(draft.version) || draft.version < 1)) {
		fieldErrors.version = 'Versi set wajib valid saat memperbarui.';
	}
	if (draft.isPublished && draft.items.length === 0) {
		fieldErrors.items = 'Set choukai harus memiliki minimal 1 soal sebelum dipublikasikan.';
	}

	const items: ListeningItemInput[] = [];

	draft.items.forEach((item, idx) => {
		const prefix = `items.${idx}.`;
		const promptText = coerceString(item.promptText);
		if (!promptText) {
			fieldErrors[`${prefix}prompt_text`] = 'Pertanyaan soal wajib diisi.';
		}

		if (item.script.length === 0) {
			fieldErrors[`${prefix}script`] = 'Naskah audio wajib memiliki minimal 1 giliran bicara.';
		}

		const script: ListeningScriptTurn[] = [];
		item.script.forEach((turn, tIdx) => {
			const tPrefix = `${prefix}script.${tIdx}.`;
			const speaker = coerceString(turn.speaker) || 'Narator';
			const voice = coerceString(turn.voice);
			const text = coerceString(turn.text);
			const pauseRaw = coerceString(turn.pauseMs);
			const pauseMs = pauseRaw === '' ? 0 : Number.parseInt(pauseRaw, 10);

			if (!voice) {
				fieldErrors[`${tPrefix}voice`] = 'Suara Azure TTS wajib dipilih.';
			}
			if (!text) {
				fieldErrors[`${tPrefix}text`] = 'Teks giliran bicara wajib diisi.';
			}
			if (!Number.isInteger(pauseMs) || pauseMs < 0 || pauseMs > LISTENING_MAX_PAUSE_MS) {
				fieldErrors[`${tPrefix}pause_ms`] = `Jeda harus antara 0 sampai ${LISTENING_MAX_PAUSE_MS} ms.`;
			}

			const furiganaParsed = parseFuriganaJson(turn.furiganaJson);
			if (furiganaParsed.error) {
				fieldErrors[`${tPrefix}furigana`] = furiganaParsed.error;
			}

			script.push({
				speaker,
				voice,
				text,
				furigana: furiganaParsed.value ?? [],
				pause_ms: Number.isInteger(pauseMs) && pauseMs >= 0 ? pauseMs : 0
			});
		});

		if (item.options.length < 2 || item.options.length > 6) {
			fieldErrors[`${prefix}options`] = 'Setiap soal harus memiliki antara 2 sampai 6 pilihan jawaban.';
		}

		const options: ListeningOptionInput[] = [];
		item.options.forEach((opt, oIdx) => {
			const oPrefix = `${prefix}options.${oIdx}.`;
			const label = coerceString(opt.label);
			const imageMediaId = coerceString(opt.imageMediaId);
			const scriptText = coerceString(opt.scriptText);
			const voice = coerceString(opt.voice);

			if (!label && !imageMediaId && !scriptText) {
				fieldErrors[`${oPrefix}label`] =
					'Opsi harus memiliki teks label, gambar, atau naskah audio opsi.';
			}

			const builtOpt: ListeningOptionInput = { index: oIdx };
			if (label) builtOpt.label = label;
			if (imageMediaId) builtOpt.image_media_id = imageMediaId;
			if (scriptText) {
				builtOpt.script_text = scriptText;
				builtOpt.voice = voice || LISTENING_DEFAULT_VOICE;
			}
			options.push(builtOpt);
		});

		const correctIndex = Number.parseInt(coerceString(item.correctIndex), 10);
		if (!Number.isInteger(correctIndex) || correctIndex < 0 || correctIndex >= item.options.length) {
			fieldErrors[`${prefix}correct_index`] = 'Indeks jawaban benar di luar jumlah pilihan.';
		}

		const builtItem: ListeningItemInput = {
			item_type: item.itemType,
			order_index: idx + 1,
			prompt_text: promptText,
			question_position: item.questionPosition,
			script,
			options,
			correct_index: Number.isInteger(correctIndex) ? correctIndex : 0,
			explanation_html: coerceString(item.explanationHtml)
		};

		// Preserve existing item UUID on PUT so backend keeps rendered audio & attempt references.
		// Never send item id on POST create.
		const itemId = coerceString(item.id);
		if (isUpdate && itemId) {
			builtItem.id = itemId;
		}

		const situationImageMediaId = coerceString(item.situationImageMediaId);
		if (situationImageMediaId) {
			builtItem.situation_image_media_id = situationImageMediaId;
		}

		items.push(builtItem);
	});

	if (Object.keys(fieldErrors).length > 0) {
		return { fieldErrors };
	}

	const payload: ListeningSetPayload = {
		title,
		description,
		level: draft.level,
		item_type: draft.itemType,
		order_index: orderIndex,
		is_published: Boolean(draft.isPublished),
		items
	};

	if (isUpdate) {
		payload.version = draft.version;
	}

	return { payload, fieldErrors: {} };
}

export function isListeningVersionConflict(cause: unknown): boolean {
	return cause instanceof ListeningApiError && cause.status === 409;
}

export function isListeningServiceUnavailable(cause: unknown): boolean {
	return cause instanceof ListeningApiError && cause.status === 503;
}
