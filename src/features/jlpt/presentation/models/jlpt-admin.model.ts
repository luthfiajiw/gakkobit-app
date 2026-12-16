import {
	JLPT_DEFAULT_AUDIO_PAUSE_SEC,
	JLPT_DEFAULT_VOICE,
	JLPT_MONDAI_META,
	getAllowedMondaiTypes,
	type JlptAdminOption,
	type JlptAdminQuestionOptionInput,
	type JlptMondaiType,
	type JlptNarabekaeSlots,
	type JlptQuestionLevel,
	type JlptScriptTurn,
	type JlptSection
} from '../../domain/entities/jlpt.entity';

export function getExpectedOptionCount(mondaiType: JlptMondaiType): 3 | 4 {
	return JLPT_MONDAI_META[mondaiType]?.optionCount ?? 4;
}

export function normalizeOptionsForMondai(
	mondaiType: JlptMondaiType,
	existing: readonly JlptAdminOption[] = []
): JlptAdminOption[] {
	const count = getExpectedOptionCount(mondaiType);
	const result: JlptAdminOption[] = [];
	for (let i = 0; i < count; i++) {
		const prev = existing[i];
		result.push({
			index: i,
			label: prev?.label ?? '',
			image_media_id: prev?.image_media_id ?? null,
			image_url: prev?.image_url ?? '',
			script_text: prev?.script_text ?? '',
			voice: prev?.voice || JLPT_DEFAULT_VOICE,
			script_hash: prev?.script_hash ?? '',
			audio_media_id: prev?.audio_media_id ?? null,
			audio_url: prev?.audio_url ?? ''
		});
	}
	return result;
}

export function toOptionInputs(
	options: readonly JlptAdminOption[]
): JlptAdminQuestionOptionInput[] {
	return options.map((opt) => ({
		label: opt.label?.trim() || undefined,
		image_media_id: opt.image_media_id || null,
		script_text: opt.script_text?.trim() || undefined,
		voice: opt.voice?.trim() || undefined,
		audio_media_id: opt.audio_media_id || null
	}));
}

export function ensureValidMondaiForLevelSection(
	level: JlptQuestionLevel,
	section: JlptSection,
	current: JlptMondaiType
): JlptMondaiType {
	const allowed = getAllowedMondaiTypes(level, section);
	if (allowed.some((m) => m.value === current)) {
		return current;
	}
	return allowed[0]?.value ?? 'kanji_yomi';
}

export function createDefaultScriptTurn(voice = JLPT_DEFAULT_VOICE): JlptScriptTurn {
	return {
		speaker: 'ナレーター',
		voice,
		text: '',
		furigana: [],
		pause_ms: 500
	};
}

export function createDefaultNarabekaeSlots(): JlptNarabekaeSlots {
	return {
		prefix: '',
		suffix: '',
		star_slot: 2
	};
}

export function normalizeAudioPauseSec(value: number | null | undefined): number {
	if (typeof value !== 'number' || !Number.isFinite(value) || value < 1) {
		return JLPT_DEFAULT_AUDIO_PAUSE_SEC;
	}
	return Math.min(60, Math.round(value));
}

export function sanitizeScriptTurns(turns: readonly JlptScriptTurn[]): JlptScriptTurn[] {
	return turns
		.filter((t) => t.text.trim().length > 0)
		.map((t) => ({
			speaker: t.speaker.trim() || 'ナレーター',
			voice: t.voice.trim() || JLPT_DEFAULT_VOICE,
			text: t.text.trim(),
			furigana: Array.isArray(t.furigana) ? t.furigana : [],
			pause_ms: Number.isFinite(t.pause_ms)
				? Math.max(0, Math.min(5000, Math.round(t.pause_ms)))
				: 500
		}));
}
