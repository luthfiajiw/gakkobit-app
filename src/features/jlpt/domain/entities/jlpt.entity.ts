import { HttpError } from '$lib/http/http-error';
import type { PaginationQueryOptions } from '$lib/models/pagination.model';
import {
	LISTENING_FALLBACK_VOICES,
	type ListeningFurigana,
	type ListeningMedia,
	type ListeningScriptTurn,
	type ListeningVoiceInfo
} from '$features/listening/domain/entities/listening.entity';

export const JLPT_LEVELS = ['N5', 'N4', 'N3', 'N2', 'N1'] as const;
export type JlptLevel = (typeof JLPT_LEVELS)[number];
export const JLPT_QUESTION_LEVELS = ['KANA', 'N5', 'N4', 'N3', 'N2', 'N1'] as const;
export type JlptQuestionLevel = (typeof JLPT_QUESTION_LEVELS)[number];

export const JLPT_SECTIONS = ['moji_goi', 'bunpou', 'dokkai', 'choukai'] as const;
export type JlptSection = (typeof JLPT_SECTIONS)[number];

export const JLPT_QUESTION_USAGES = ['mock', 'placement'] as const;
export type JlptQuestionUsage = (typeof JLPT_QUESTION_USAGES)[number];

export const JLPT_TIMED_SESSION_CODES = [
	'gengo_dokkai',
	'moji_goi',
	'bunpou_dokkai',
	'choukai'
] as const;
export type JlptTimedSessionCode = (typeof JLPT_TIMED_SESSION_CODES)[number];

export const JLPT_SCORED_SECTION_CODES = ['gengo', 'dokkai', 'gengo_dokkai', 'choukai'] as const;
export type JlptScoredSectionCode = (typeof JLPT_SCORED_SECTION_CODES)[number];

export const JLPT_ATTEMPT_STATUSES = ['in_progress', 'submitted', 'expired'] as const;
export type JlptAttemptStatus = (typeof JLPT_ATTEMPT_STATUSES)[number];

export const JLPT_SESSION_ATTEMPT_STATUSES = [
	'not_started',
	'in_progress',
	'submitted',
	'expired'
] as const;
export type JlptSessionAttemptStatus = (typeof JLPT_SESSION_ATTEMPT_STATUSES)[number];

export const JLPT_MONDAI_TYPES = [
	// moji_goi
	'kanji_yomi',
	'hyouki',
	'gokeisei',
	'bunmyaku_kitei',
	'iikae',
	'youhou',
	// bunpou
	'bunpou_keishiki',
	'narabekae',
	'bunshou_bunpou',
	// dokkai
	'naiyou_rikai_tanbun',
	'naiyou_rikai_chuubun',
	'naiyou_rikai_choubun',
	'tougou_rikai_dokkai',
	'shuchou_rikai',
	'jouhou_kensaku',
	// choukai
	'kadai_rikai',
	'point_rikai',
	'gaiyou_rikai',
	'hatsuwa_hyougen',
	'sokuji_outou',
	'tougou_rikai_choukai'
] as const;
export type JlptMondaiType = (typeof JLPT_MONDAI_TYPES)[number];

export const JLPT_MAX_IMAGE_BYTES = 2 * 1024 * 1024;
export const JLPT_MAX_AUDIO_BYTES = 10 * 1024 * 1024;
export const JLPT_DEFAULT_AUDIO_PAUSE_SEC = 10;
export const JLPT_DEFAULT_VOICE = 'ja-JP-NanamiNeural';
export const JLPT_FALLBACK_VOICES: readonly ListeningVoiceInfo[] = LISTENING_FALLBACK_VOICES;

export type JlptFurigana = ListeningFurigana;
export type JlptScriptTurn = ListeningScriptTurn;
export type JlptVoiceInfo = ListeningVoiceInfo;
export type JlptMedia = ListeningMedia;

export interface JlptSectionMeta {
	value: JlptSection;
	label: string;
	japaneseLabel: string;
}

export const JLPT_SECTION_META: Record<JlptSection, JlptSectionMeta> = {
	moji_goi: { value: 'moji_goi', label: 'Moji-Goi (Kosakata)', japaneseLabel: '文字・語彙' },
	bunpou: { value: 'bunpou', label: 'Bunpou (Tata Bahasa)', japaneseLabel: '文法' },
	dokkai: { value: 'dokkai', label: 'Dokkai (Membaca)', japaneseLabel: '読解' },
	choukai: { value: 'choukai', label: 'Choukai (Menyimak)', japaneseLabel: '聴解' }
};

export interface JlptMondaiMeta {
	value: JlptMondaiType;
	section: JlptSection;
	levels: readonly JlptLevel[];
	optionCount: 3 | 4;
	japaneseLabel: string;
	label: string;
	description: string;
}

export const JLPT_MONDAI_META: Record<JlptMondaiType, JlptMondaiMeta> = {
	kanji_yomi: {
		value: 'kanji_yomi',
		section: 'moji_goi',
		levels: ['N5', 'N4', 'N3', 'N2', 'N1'],
		optionCount: 4,
		japaneseLabel: '漢字読み',
		label: 'Bacaan Kanji',
		description: 'Pilih cara baca hiragana yang tepat untuk kanji bergaris bawah.'
	},
	hyouki: {
		value: 'hyouki',
		section: 'moji_goi',
		levels: ['N5', 'N4', 'N3', 'N2'],
		optionCount: 4,
		japaneseLabel: '表記',
		label: 'Penulisan Kanji/Katakana',
		description: 'Pilih penulisan kanji atau katakana yang sesuai dengan kata bergaris bawah.'
	},
	gokeisei: {
		value: 'gokeisei',
		section: 'moji_goi',
		levels: ['N2'],
		optionCount: 4,
		japaneseLabel: '語形成',
		label: 'Pembentukan Kata',
		description: 'Pilih imbuhan atau unsur kata yang tepat untuk melengkapi kata majemuk.'
	},
	bunmyaku_kitei: {
		value: 'bunmyaku_kitei',
		section: 'moji_goi',
		levels: ['N5', 'N4', 'N3', 'N2', 'N1'],
		optionCount: 4,
		japaneseLabel: '文脈規定',
		label: 'Kosakata Sesuai Konteks',
		description: 'Pilih kosakata paling tepat untuk mengisi bagian kosong dalam kalimat.'
	},
	iikae: {
		value: 'iikae',
		section: 'moji_goi',
		levels: ['N5', 'N4', 'N3', 'N2', 'N1'],
		optionCount: 4,
		japaneseLabel: '言い換え類義',
		label: 'Sinonim / Parafrase',
		description: 'Pilih kalimat atau ungkapan dengan makna paling dekat.'
	},
	youhou: {
		value: 'youhou',
		section: 'moji_goi',
		levels: ['N4', 'N3', 'N2', 'N1'],
		optionCount: 4,
		japaneseLabel: '用法',
		label: 'Penggunaan Kata',
		description: 'Pilih kalimat yang menggunakan kata sasaran secara alami dan tepat.'
	},
	bunpou_keishiki: {
		value: 'bunpou_keishiki',
		section: 'bunpou',
		levels: ['N5', 'N4', 'N3', 'N2', 'N1'],
		optionCount: 4,
		japaneseLabel: '文の文法1（文法形式の判断）',
		label: 'Bentuk Tata Bahasa',
		description: 'Pilih partikel atau pola tata bahasa yang tepat untuk melengkapi kalimat.'
	},
	narabekae: {
		value: 'narabekae',
		section: 'bunpou',
		levels: ['N5', 'N4', 'N3', 'N2', 'N1'],
		optionCount: 4,
		japaneseLabel: '文の文法2（文の組み立て ★）',
		label: 'Susun Kalimat (★)',
		description: 'Susun keempat frasa secara benar lalu pilih frasa yang menempati posisi ★.'
	},
	bunshou_bunpou: {
		value: 'bunshou_bunpou',
		section: 'bunpou',
		levels: ['N5', 'N4', 'N3', 'N2', 'N1'],
		optionCount: 4,
		japaneseLabel: '文章の文法',
		label: 'Tata Bahasa dalam Wacana',
		description: 'Pilih tata bahasa yang tepat sesuai alur teks bacaan.'
	},
	naiyou_rikai_tanbun: {
		value: 'naiyou_rikai_tanbun',
		section: 'dokkai',
		levels: ['N5', 'N4', 'N3', 'N2', 'N1'],
		optionCount: 4,
		japaneseLabel: '内容理解（短文）',
		label: 'Pemahaman Bacaan Pendek',
		description: 'Pahami isi bacaan singkat seperti memo, email, atau pengumuman.'
	},
	naiyou_rikai_chuubun: {
		value: 'naiyou_rikai_chuubun',
		section: 'dokkai',
		levels: ['N5', 'N4', 'N3', 'N2', 'N1'],
		optionCount: 4,
		japaneseLabel: '内容理解（中文）',
		label: 'Pemahaman Bacaan Menengah',
		description: 'Pahami gagasan dan detail penting dari bacaan menengah.'
	},
	naiyou_rikai_choubun: {
		value: 'naiyou_rikai_choubun',
		section: 'dokkai',
		levels: ['N3', 'N1'],
		optionCount: 4,
		japaneseLabel: '内容理解（長文）',
		label: 'Pemahaman Bacaan Panjang',
		description: 'Analisis struktur, argumen, dan kesimpulan bacaan panjang.'
	},
	tougou_rikai_dokkai: {
		value: 'tougou_rikai_dokkai',
		section: 'dokkai',
		levels: ['N2', 'N1'],
		optionCount: 4,
		japaneseLabel: '統合理解（読解）',
		label: 'Pemahaman Terpadu (A/B)',
		description: 'Bandingkan dan gabungkan informasi dari dua bacaan A dan B.'
	},
	shuchou_rikai: {
		value: 'shuchou_rikai',
		section: 'dokkai',
		levels: ['N2', 'N1'],
		optionCount: 4,
		japaneseLabel: '主張理解',
		label: 'Pemahaman Opini Penulis',
		description: 'Tangkap pendapat utama dan maksud penulis dari esai panjang.'
	},
	jouhou_kensaku: {
		value: 'jouhou_kensaku',
		section: 'dokkai',
		levels: ['N5', 'N4', 'N3', 'N2', 'N1'],
		optionCount: 4,
		japaneseLabel: '情報検索',
		label: 'Pencarian Informasi',
		description: 'Temukan informasi spesifik dari brosur, tabel, jadwal, atau infografis.'
	},
	kadai_rikai: {
		value: 'kadai_rikai',
		section: 'choukai',
		levels: ['N5', 'N4', 'N3', 'N2', 'N1'],
		optionCount: 4,
		japaneseLabel: '課題理解',
		label: 'Pemahaman Tugas',
		description: 'Pahami tindakan konkret yang harus dilakukan pembicara selanjutnya.'
	},
	point_rikai: {
		value: 'point_rikai',
		section: 'choukai',
		levels: ['N5', 'N4', 'N3', 'N2', 'N1'],
		optionCount: 4,
		japaneseLabel: 'ポイント理解',
		label: 'Pemahaman Poin Utama',
		description: 'Fokus mendengarkan informasi kunci sesuai pertanyaan.'
	},
	gaiyou_rikai: {
		value: 'gaiyou_rikai',
		section: 'choukai',
		levels: ['N3', 'N2', 'N1'],
		optionCount: 4,
		japaneseLabel: '概要理解',
		label: 'Pemahaman Garis Besar',
		description: 'Tangkap tema atau maksud keseluruhan dari dialog/monolog.'
	},
	hatsuwa_hyougen: {
		value: 'hatsuwa_hyougen',
		section: 'choukai',
		levels: ['N5', 'N4', 'N3'],
		optionCount: 4,
		japaneseLabel: '発話表現',
		label: 'Ungkapan Situasi',
		description: 'Pilih ungkapan paling tepat berdasarkan situasi gambar.'
	},
	sokuji_outou: {
		value: 'sokuji_outou',
		section: 'choukai',
		levels: ['N5', 'N4', 'N3', 'N2', 'N1'],
		optionCount: 3,
		japaneseLabel: '即時応答',
		label: 'Respons Cepat (3 Opsi)',
		description: 'Dengarkan ucapan singkat lalu pilih balasan paling alami dari 3 pilihan.'
	},
	tougou_rikai_choukai: {
		value: 'tougou_rikai_choukai',
		section: 'choukai',
		levels: ['N2', 'N1'],
		optionCount: 4,
		japaneseLabel: '統合理解（聴解）',
		label: 'Pemahaman Terpadu (Choukai)',
		description: 'Gabungkan beberapa informasi dari percakapan panjang.'
	}
};

export interface JlptBlueprintTimedSession {
	session_code: JlptTimedSessionCode;
	title: string;
	order_index: number;
	duration_minutes: number;
	sections: JlptSection[];
}

export interface JlptBlueprintScoredSection {
	section_code: JlptScoredSectionCode;
	title: string;
	max_score: number;
	min_pass_score: number;
	sections: JlptSection[];
}

export interface JlptLevelBlueprint {
	level: JlptLevel;
	max_total_score: number;
	total_pass_mark: number;
	timed_sessions: JlptBlueprintTimedSession[];
	scored_sections: JlptBlueprintScoredSection[];
}

export const JLPT_FALLBACK_BLUEPRINTS: Record<JlptLevel, JlptLevelBlueprint> = {
	N5: {
		level: 'N5',
		max_total_score: 180,
		total_pass_mark: 80,
		timed_sessions: [
			{
				session_code: 'moji_goi',
				title: 'Moji-Goi (Kosakata)',
				order_index: 0,
				duration_minutes: 20,
				sections: ['moji_goi']
			},
			{
				session_code: 'bunpou_dokkai',
				title: 'Bunpou & Dokkai (Tata Bahasa & Membaca)',
				order_index: 1,
				duration_minutes: 40,
				sections: ['bunpou', 'dokkai']
			},
			{
				session_code: 'choukai',
				title: 'Choukai (Menyimak)',
				order_index: 2,
				duration_minutes: 30,
				sections: ['choukai']
			}
		],
		scored_sections: [
			{
				section_code: 'gengo_dokkai',
				title: 'Pengetahuan Bahasa & Membaca',
				max_score: 120,
				min_pass_score: 38,
				sections: ['moji_goi', 'bunpou', 'dokkai']
			},
			{
				section_code: 'choukai',
				title: 'Menyimak (Choukai)',
				max_score: 60,
				min_pass_score: 19,
				sections: ['choukai']
			}
		]
	},
	N4: {
		level: 'N4',
		max_total_score: 180,
		total_pass_mark: 90,
		timed_sessions: [
			{
				session_code: 'moji_goi',
				title: 'Moji-Goi (Kosakata)',
				order_index: 0,
				duration_minutes: 25,
				sections: ['moji_goi']
			},
			{
				session_code: 'bunpou_dokkai',
				title: 'Bunpou & Dokkai (Tata Bahasa & Membaca)',
				order_index: 1,
				duration_minutes: 55,
				sections: ['bunpou', 'dokkai']
			},
			{
				session_code: 'choukai',
				title: 'Choukai (Menyimak)',
				order_index: 2,
				duration_minutes: 35,
				sections: ['choukai']
			}
		],
		scored_sections: [
			{
				section_code: 'gengo_dokkai',
				title: 'Pengetahuan Bahasa & Membaca',
				max_score: 120,
				min_pass_score: 38,
				sections: ['moji_goi', 'bunpou', 'dokkai']
			},
			{
				section_code: 'choukai',
				title: 'Menyimak (Choukai)',
				max_score: 60,
				min_pass_score: 19,
				sections: ['choukai']
			}
		]
	},
	N3: {
		level: 'N3',
		max_total_score: 180,
		total_pass_mark: 95,
		timed_sessions: [
			{
				session_code: 'moji_goi',
				title: 'Moji-Goi (Kosakata)',
				order_index: 0,
				duration_minutes: 30,
				sections: ['moji_goi']
			},
			{
				session_code: 'bunpou_dokkai',
				title: 'Bunpou & Dokkai (Tata Bahasa & Membaca)',
				order_index: 1,
				duration_minutes: 70,
				sections: ['bunpou', 'dokkai']
			},
			{
				session_code: 'choukai',
				title: 'Choukai (Menyimak)',
				order_index: 2,
				duration_minutes: 40,
				sections: ['choukai']
			}
		],
		scored_sections: [
			{
				section_code: 'gengo',
				title: 'Pengetahuan Bahasa (Moji-Goi & Bunpou)',
				max_score: 60,
				min_pass_score: 19,
				sections: ['moji_goi', 'bunpou']
			},
			{
				section_code: 'dokkai',
				title: 'Membaca (Dokkai)',
				max_score: 60,
				min_pass_score: 19,
				sections: ['dokkai']
			},
			{
				section_code: 'choukai',
				title: 'Menyimak (Choukai)',
				max_score: 60,
				min_pass_score: 19,
				sections: ['choukai']
			}
		]
	},
	N2: {
		level: 'N2',
		max_total_score: 180,
		total_pass_mark: 90,
		timed_sessions: [
			{
				session_code: 'gengo_dokkai',
				title: 'Gengo Chishiki & Dokkai',
				order_index: 0,
				duration_minutes: 105,
				sections: ['moji_goi', 'bunpou', 'dokkai']
			},
			{
				session_code: 'choukai',
				title: 'Choukai (Menyimak)',
				order_index: 1,
				duration_minutes: 50,
				sections: ['choukai']
			}
		],
		scored_sections: [
			{
				section_code: 'gengo',
				title: 'Pengetahuan Bahasa (Moji-Goi & Bunpou)',
				max_score: 60,
				min_pass_score: 19,
				sections: ['moji_goi', 'bunpou']
			},
			{
				section_code: 'dokkai',
				title: 'Membaca (Dokkai)',
				max_score: 60,
				min_pass_score: 19,
				sections: ['dokkai']
			},
			{
				section_code: 'choukai',
				title: 'Menyimak (Choukai)',
				max_score: 60,
				min_pass_score: 19,
				sections: ['choukai']
			}
		]
	},
	N1: {
		level: 'N1',
		max_total_score: 180,
		total_pass_mark: 100,
		timed_sessions: [
			{
				session_code: 'gengo_dokkai',
				title: 'Gengo Chishiki & Dokkai',
				order_index: 0,
				duration_minutes: 110,
				sections: ['moji_goi', 'bunpou', 'dokkai']
			},
			{
				session_code: 'choukai',
				title: 'Choukai (Menyimak)',
				order_index: 1,
				duration_minutes: 55,
				sections: ['choukai']
			}
		],
		scored_sections: [
			{
				section_code: 'gengo',
				title: 'Pengetahuan Bahasa (Moji-Goi & Bunpou)',
				max_score: 60,
				min_pass_score: 19,
				sections: ['moji_goi', 'bunpou']
			},
			{
				section_code: 'dokkai',
				title: 'Membaca (Dokkai)',
				max_score: 60,
				min_pass_score: 19,
				sections: ['dokkai']
			},
			{
				section_code: 'choukai',
				title: 'Menyimak (Choukai)',
				max_score: 60,
				min_pass_score: 19,
				sections: ['choukai']
			}
		]
	}
};

export function isJlptLevel(value: string | null | undefined): value is JlptLevel {
	return Boolean(value && (JLPT_LEVELS as readonly string[]).includes(value));
}

export function isJlptSection(value: string | null | undefined): value is JlptSection {
	return Boolean(value && (JLPT_SECTIONS as readonly string[]).includes(value));
}

export function isJlptMondaiType(value: string | null | undefined): value is JlptMondaiType {
	return Boolean(value && (JLPT_MONDAI_TYPES as readonly string[]).includes(value));
}

export function getMondaiMeta(type: string): JlptMondaiMeta {
	if (type in JLPT_MONDAI_META) {
		return JLPT_MONDAI_META[type as JlptMondaiType];
	}
	return JLPT_MONDAI_META.kanji_yomi;
}

export function getAllowedMondaiTypes(
	level: JlptQuestionLevel,
	section: JlptSection
): JlptMondaiMeta[] {
	if (level === 'KANA') {
		if (section !== 'moji_goi') return [];
		return [JLPT_MONDAI_META.kanji_yomi, JLPT_MONDAI_META.hyouki, JLPT_MONDAI_META.bunmyaku_kitei];
	}
	return Object.values(JLPT_MONDAI_META).filter(
		(meta) => meta.section === section && meta.levels.includes(level)
	);
}

export function getSessionAllowedSections(
	level: JlptLevel,
	sessionCode: JlptTimedSessionCode
): JlptSection[] {
	const blueprint = JLPT_FALLBACK_BLUEPRINTS[level];
	const session = blueprint.timed_sessions.find((s) => s.session_code === sessionCode);
	return session ? [...session.sections] : [];
}

// --- Shared JSON Shapes ---

export interface JlptNarabekaeSlots {
	prefix: string;
	suffix: string;
	star_slot: number;
}

export interface JlptStudentOption {
	index: number;
	label?: string;
	image_url?: string;
	audio_url?: string;
}

export interface JlptAdminOption {
	index: number;
	label?: string;
	image_media_id?: string | null;
	image_url?: string;
	script_text?: string;
	voice?: string;
	script_hash?: string;
	audio_media_id?: string | null;
	audio_url?: string;
}

export interface JlptScoredSectionResult {
	section_code: JlptScoredSectionCode;
	title: string;
	raw_earned: number;
	raw_possible: number;
	scaled_score: number;
	max_score: number;
	min_pass_score: number;
	passed_min: boolean;
	correct_count: number;
	total_questions: number;
}

// --- Admin DTOs ---

export interface JlptAdminStimulusGroup {
	id: string;
	level: JlptLevel;
	level_id: string;
	section: JlptSection;
	title: string;
	content_html: string;
	image_media_id?: string | null;
	image_url?: string;
	audio_media_id?: string | null;
	audio_url?: string;
	audio_script: JlptScriptTurn[];
	audio_script_hash?: string;
	question_count?: number;
	created_at: string;
	updated_at: string;
}

export interface JlptAdminStimulusGroupPayload {
	level: JlptLevel;
	section: JlptSection;
	title: string;
	content_html: string;
	image_media_id?: string | null;
	audio_media_id?: string | null;
	audio_script: JlptScriptTurn[];
}

export interface JlptAdminQuestionSummary {
	id: string;
	level: JlptQuestionLevel;
	level_id?: string | null;
	section: JlptSection;
	mondai_type: JlptMondaiType;
	usage: JlptQuestionUsage;
	stimulus_group_id?: string | null;
	stimulus_group_title?: string;
	prompt_text: string;
	points_weight: number;
	has_audio?: boolean;
	is_active: boolean;
	version: number;
	assigned_package_id?: string | null;
	assigned_package_title?: string | null;
	created_at: string;
	updated_at: string;
}

export interface JlptAdminQuestionDetail extends JlptAdminQuestionSummary {
	prompt_html: string;
	narabekae_slots?: JlptNarabekaeSlots | null;
	options: JlptAdminOption[];
	correct_index: number;
	explanation_html: string;
	audio_media_id?: string | null;
	audio_url?: string;
	audio_script: JlptScriptTurn[];
	audio_script_hash?: string;
	audio_pause_sec: number;
	image_media_id?: string | null;
	image_url?: string;
	grammar_point_id?: string | null;
	kanji_id?: string | null;
	kotoba_id?: string | null;
}

export interface JlptAdminQuestionOptionInput {
	label?: string;
	image_media_id?: string | null;
	script_text?: string;
	voice?: string;
	audio_media_id?: string | null;
}

export interface JlptAdminQuestionPayload {
	level: JlptQuestionLevel;
	section: JlptSection;
	mondai_type: JlptMondaiType;
	usage: JlptQuestionUsage;
	stimulus_group_id?: string | null;
	prompt_text: string;
	prompt_html: string;
	narabekae_slots?: JlptNarabekaeSlots | null;
	options: JlptAdminQuestionOptionInput[];
	correct_index: number;
	explanation_html: string;
	points_weight: number;
	audio_media_id?: string | null;
	audio_script: JlptScriptTurn[];
	audio_pause_sec: number;
	image_media_id?: string | null;
	grammar_point_id?: string | null;
	kanji_id?: string | null;
	kotoba_id?: string | null;
	is_active: boolean;
	version?: number;
}

export interface JlptRenderAudioResult {
	rendered_count: number;
	cached_count: number;
	audio_url?: string;
}

export interface JlptAdminPackageSummary {
	id: string;
	level: JlptLevel;
	level_id: string;
	code: string;
	title: string;
	description: string;
	order_index: number;
	is_free_teaser: boolean;
	is_published: boolean;
	total_questions: number;
	total_duration_minutes: number;
	version: number;
	created_at: string;
	updated_at: string;
}

export interface JlptAdminPackageQuestionItem {
	id?: string;
	question_id: string;
	order_index: number;
	points_weight: number;
	section: JlptSection;
	mondai_type: JlptMondaiType;
	prompt_text: string;
	stimulus_group_id?: string | null;
	stimulus_group_title?: string;
	has_audio?: boolean;
}

export interface JlptAdminPackageSession {
	id: string;
	session_code: JlptTimedSessionCode;
	title: string;
	order_index: number;
	duration_minutes: number;
	questions: JlptAdminPackageQuestionItem[];
}

export interface JlptAdminPackageDetail extends JlptAdminPackageSummary {
	sessions: JlptAdminPackageSession[];
}

export interface JlptAdminCreatePackagePayload {
	level: JlptLevel;
	code: string;
	title: string;
	description: string;
	order_index: number;
	is_free_teaser: boolean;
}

export interface JlptAdminUpdatePackageSessionInput {
	session_code: JlptTimedSessionCode;
	questions: Array<{
		question_id: string;
		order_index: number;
		points_weight: number;
	}>;
}

export interface JlptAdminUpdatePackagePayload {
	title: string;
	description: string;
	order_index: number;
	is_free_teaser: boolean;
	version: number;
	sessions: JlptAdminUpdatePackageSessionInput[];
}

// --- Student DTOs ---

export interface JlptStudentPackageSessionSummary {
	id: string;
	session_code: JlptTimedSessionCode;
	title: string;
	order_index: number;
	duration_minutes: number;
	question_count: number;
}

export interface JlptStudentPackageSummary {
	id: string;
	code: string;
	title: string;
	description: string;
	level: JlptLevel;
	order_index: number;
	is_free: boolean;
	has_access: boolean;
	total_questions: number;
	total_duration_minutes: number;
	sessions: JlptStudentPackageSessionSummary[];
	attempts_count: number;
	best_estimated_score: number | null;
	best_estimated_passed: boolean | null;
	in_progress_attempt_id: string | null;
	in_progress_resume_until: string | null;
}

export interface JlptStudentAttemptHistoryItem {
	attempt_id: string;
	attempt_number: number;
	is_first_attempt: boolean;
	status: JlptAttemptStatus;
	estimated_total_score: number | null;
	estimated_passed: boolean | null;
	started_at: string;
	submitted_at: string | null;
	resume_until: string | null;
}

export interface JlptStudentPackageDetail extends JlptStudentPackageSummary {
	blueprint?: JlptLevelBlueprint;
	attempts: JlptStudentAttemptHistoryItem[];
}

export interface JlptSessionAttemptSummary {
	session_attempt_id: string;
	package_session_id: string;
	session_code: JlptTimedSessionCode;
	title: string;
	order_index: number;
	duration_minutes: number;
	question_count: number;
	answered_count: number;
	status: JlptSessionAttemptStatus;
	started_at: string | null;
	expires_at: string | null;
	submitted_at: string | null;
}

export interface JlptAttemptState {
	attempt_id: string;
	package_id: string;
	package_title: string;
	level: JlptLevel;
	attempt_number: number;
	is_first_attempt: boolean;
	status: JlptAttemptStatus;
	server_now: string;
	started_at: string;
	resume_until: string;
	submitted_at?: string | null;
	sessions: JlptSessionAttemptSummary[];
}

export interface JlptStudentStimulusGroup {
	id: string;
	title: string;
	content_html: string;
	image_url?: string;
	audio_url?: string;
}

export interface JlptActiveQuestion {
	question_id: string;
	order_index: number;
	section: JlptSection;
	mondai_type: JlptMondaiType;
	stimulus_group_id?: string | null;
	prompt_text: string;
	prompt_html: string;
	narabekae_slots?: JlptNarabekaeSlots | null;
	audio_url?: string;
	audio_pause_sec: number;
	image_url?: string;
	options: JlptStudentOption[];
	selected_index: number | null;
}

export interface JlptActiveSessionData {
	attempt_id: string;
	session_attempt_id: string;
	session_code: JlptTimedSessionCode;
	title: string;
	order_index: number;
	duration_minutes: number;
	status: JlptSessionAttemptStatus;
	server_now: string;
	started_at: string;
	expires_at: string;
	resume_until: string;
	is_choukai: boolean;
	stimulus_groups: JlptStudentStimulusGroup[];
	questions: JlptActiveQuestion[];
}

export interface JlptAnswerInput {
	question_id: string;
	selected_index: number;
}

export interface JlptSaveAnswersResult {
	saved_count: number;
	answered_count: number;
	server_now: string;
	expires_at: string;
}

export interface JlptAttemptResultSummary {
	is_estimate: boolean;
	estimated_total_score: number;
	max_total_score: number;
	total_pass_mark: number;
	estimated_passed: boolean;
	passed_total: boolean;
	all_sections_passed: boolean;
	section_scores: JlptScoredSectionResult[];
	total_questions: number;
	correct_count: number;
	is_first_attempt: boolean;
	attempt_number: number;
	submitted_at: string;
}

export interface JlptSessionSubmitResult {
	attempt: JlptAttemptState;
	attempt_completed: boolean;
	result?: JlptAttemptResultSummary | null;
	xp_awarded?: number;
	today_xp?: number;
	daily_xp_goal?: number;
	current_streak?: number;
}

export interface JlptReviewQuestion {
	question_id: string;
	order_index: number;
	section: JlptSection;
	mondai_type: JlptMondaiType;
	stimulus_group_id?: string | null;
	prompt_text: string;
	prompt_html: string;
	narabekae_slots?: JlptNarabekaeSlots | null;
	audio_url?: string;
	image_url?: string;
	options: JlptStudentOption[];
	selected_index: number | null;
	is_correct: boolean;
	correct_index: number;
	explanation_html: string;
	audio_script?: JlptScriptTurn[];
	grammar_point_id?: string | null;
	kanji_id?: string | null;
	kotoba_id?: string | null;
}

export interface JlptReviewSession {
	session_attempt_id: string;
	session_code: JlptTimedSessionCode;
	title: string;
	order_index: number;
	duration_minutes: number;
	status: JlptSessionAttemptStatus;
	stimulus_groups: JlptStudentStimulusGroup[];
	questions: JlptReviewQuestion[];
}

export interface JlptAttemptDetailData {
	attempt: JlptAttemptState;
	active_session?: JlptActiveSessionData | null;
	result?: JlptAttemptResultSummary | null;
	review_sessions?: JlptReviewSession[] | null;
}

// --- Query types ---

export interface JlptAdminStimulusListQuery extends PaginationQueryOptions {
	level?: string;
	section?: string;
}

export interface JlptAdminQuestionListQuery extends PaginationQueryOptions {
	level?: string;
	section?: string;
	mondai_type?: string;
	usage?: string;
	unassigned_mock?: boolean;
}

export interface JlptAdminPackageListQuery extends PaginationQueryOptions {
	level?: string;
}

export interface JlptStudentPackageListQuery extends PaginationQueryOptions {
	level?: string;
}

export class JlptApiError extends HttpError {
	constructor(
		status: number,
		message: string,
		public readonly code: string = '',
		public readonly fieldErrors: Record<string, string> = {}
	) {
		super(status, message);
		this.name = 'JlptApiError';
	}
}
