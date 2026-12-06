import { HttpError } from '$lib/http/http-error';
import type { PaginationQueryOptions } from '$lib/models/pagination.model';

export const LISTENING_LEVELS = ['N5', 'N4', 'N3', 'N2', 'N1'] as const;
export type ListeningLevel = (typeof LISTENING_LEVELS)[number];

export const LISTENING_ITEM_TYPES = [
	'kadai',
	'point',
	'gaiyou',
	'hatsuwa',
	'sokuji',
	'tougou'
] as const;
export type ListeningItemType = (typeof LISTENING_ITEM_TYPES)[number];

export const LISTENING_ATTEMPT_MODES = ['practice', 'simulation'] as const;
export type ListeningAttemptMode = (typeof LISTENING_ATTEMPT_MODES)[number];

export const LISTENING_QUESTION_POSITIONS = ['before', 'after', 'both'] as const;
export type ListeningQuestionPosition = (typeof LISTENING_QUESTION_POSITIONS)[number];

export const LISTENING_MAX_PAUSE_MS = 5000;
export const LISTENING_MAX_IMAGE_BYTES = 2 * 1024 * 1024;
export const LISTENING_DEFAULT_VOICE = 'ja-JP-NanamiNeural';

export interface ListeningItemTypeMeta {
	value: ListeningItemType;
	japaneseLabel: string;
	shortLabel: string;
	indonesianLabel: string;
	description: string;
	defaultQuestionPosition: ListeningQuestionPosition;
}

export const LISTENING_ITEM_TYPE_META: Record<ListeningItemType, ListeningItemTypeMeta> = {
	kadai: {
		value: 'kadai',
		japaneseLabel: '課題理解',
		shortLabel: 'Kadai',
		indonesianLabel: 'Pemahaman Tugas',
		description: 'Pahami apa yang harus dilakukan pembicara selanjutnya berdasarkan percakapan.',
		defaultQuestionPosition: 'both'
	},
	point: {
		value: 'point',
		japaneseLabel: 'ポイント理解',
		shortLabel: 'Point',
		indonesianLabel: 'Pemahaman Poin Utama',
		description: 'Fokus mendengarkan informasi penting sesuai pertanyaan yang diberikan.',
		defaultQuestionPosition: 'before'
	},
	gaiyou: {
		value: 'gaiyou',
		japaneseLabel: '概要理解',
		shortLabel: 'Gaiyou',
		indonesianLabel: 'Pemahaman Garis Besar',
		description: 'Simak keseluruhan percakapan atau monolog untuk menangkap maksud utamanya.',
		defaultQuestionPosition: 'after'
	},
	hatsuwa: {
		value: 'hatsuwa',
		japaneseLabel: '発話表現',
		shortLabel: 'Hatsuwa',
		indonesianLabel: 'Ungkapan Situasi',
		description: 'Pilih ungkapan yang tepat untuk diucapkan berdasarkan gambar situasi.',
		defaultQuestionPosition: 'after'
	},
	sokuji: {
		value: 'sokuji',
		japaneseLabel: '即時応答',
		shortLabel: 'Sokuji',
		indonesianLabel: 'Respons Cepat',
		description: 'Dengarkan pernyataan singkat lalu pilih respons balasan yang paling alami.',
		defaultQuestionPosition: 'after'
	},
	tougou: {
		value: 'tougou',
		japaneseLabel: '統合理解',
		shortLabel: 'Tougou',
		indonesianLabel: 'Pemahaman Terpadu',
		description: 'Gabungkan beberapa informasi dari dialog panjang untuk menentukan jawaban tepat.',
		defaultQuestionPosition: 'after'
	}
};

export function getListeningItemTypeMeta(type: string): ListeningItemTypeMeta {
	if (type in LISTENING_ITEM_TYPE_META) {
		return LISTENING_ITEM_TYPE_META[type as ListeningItemType];
	}
	return LISTENING_ITEM_TYPE_META.kadai;
}

export function isListeningLevel(value: string | null | undefined): value is ListeningLevel {
	return Boolean(value && (LISTENING_LEVELS as readonly string[]).includes(value));
}

export function isListeningItemType(value: string | null | undefined): value is ListeningItemType {
	return Boolean(value && (LISTENING_ITEM_TYPES as readonly string[]).includes(value));
}

export interface ListeningFurigana {
	text: string;
	reading?: string;
}

export interface ListeningVoiceInfo {
	name: string;
	gender: string;
	label: string;
	description: string;
}

export const LISTENING_FALLBACK_VOICES: readonly ListeningVoiceInfo[] = [
	{
		name: 'ja-JP-NanamiNeural',
		gender: 'female',
		label: 'Nanami',
		description: 'Perempuan — Standar / Narator'
	},
	{
		name: 'ja-JP-KeitaNeural',
		gender: 'male',
		label: 'Keita',
		description: 'Laki-laki — Standar'
	},
	{
		name: 'ja-JP-AoiNeural',
		gender: 'female',
		label: 'Aoi',
		description: 'Perempuan — Muda / Ramah'
	},
	{
		name: 'ja-JP-DaichiNeural',
		gender: 'male',
		label: 'Daichi',
		description: 'Laki-laki — Tenang'
	},
	{
		name: 'ja-JP-MayuNeural',
		gender: 'female',
		label: 'Mayu',
		description: 'Perempuan — Lembut'
	},
	{
		name: 'ja-JP-NaokiNeural',
		gender: 'male',
		label: 'Naoki',
		description: 'Laki-laki — Tegas'
	},
	{
		name: 'ja-JP-ShioriNeural',
		gender: 'female',
		label: 'Shiori',
		description: 'Perempuan — Ceria'
	}
];

export interface ListeningScriptTurn {
	speaker: string;
	voice: string;
	text: string;
	furigana: ListeningFurigana[];
	pause_ms: number;
}

export interface ListeningStudentOption {
	index: number;
	label?: string;
	image_url?: string;
	audio_url?: string;
}

export interface ListeningAdminOption {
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

export interface ListeningMedia {
	id: string;
	kind: string;
	url: string;
	mime_type: string;
	size_bytes: number;
}

export interface StudentListeningSetSummary {
	id: string;
	title: string;
	description: string;
	level: ListeningLevel;
	item_type: ListeningItemType;
	order_index: number;
	item_count: number;
	best_score: number | null;
	attempts_count: number;
	completed_today: boolean;
}

export interface StudentListeningSetOverview extends StudentListeningSetSummary {
	created_at: string;
	updated_at: string;
}

export interface StudentListeningAttemptItem {
	id: string;
	item_type: ListeningItemType;
	order_index: number;
	prompt_text: string;
	question_position: ListeningQuestionPosition;
	audio_url?: string;
	situation_image_url?: string;
	options: ListeningStudentOption[];
	selected_index?: number | null;
}

export interface ListeningAttemptStartData {
	attempt_id: string;
	set_id: string;
	title: string;
	level: ListeningLevel;
	item_type: ListeningItemType;
	mode: ListeningAttemptMode;
	started_at: string;
	items: StudentListeningAttemptItem[];
}

export interface ListeningPracticeAnswerData {
	item_id: string;
	selected_index: number;
	is_correct: boolean;
	correct_index: number;
	script: ListeningScriptTurn[];
	explanation_html: string;
}

export interface ListeningAttemptReviewItem {
	id: string;
	item_type: ListeningItemType;
	order_index: number;
	prompt_text: string;
	question_position: ListeningQuestionPosition;
	audio_url?: string;
	situation_image_url?: string;
	options: ListeningStudentOption[];
	selected_index: number | null;
	is_correct: boolean;
	correct_index: number;
	script: ListeningScriptTurn[];
	explanation_html: string;
}

export interface ListeningSubmitAttemptData {
	attempt_id: string;
	set_id: string;
	mode: ListeningAttemptMode;
	total_items: number;
	correct_count: number;
	score_percent: number;
	started_at: string;
	submitted_at: string;
	items: ListeningAttemptReviewItem[];
	xp_awarded: number;
	today_xp: number;
	daily_xp_goal: number;
	current_streak: number;
}

export interface ListeningAttemptDetailData {
	attempt_id: string;
	set_id: string;
	title: string;
	level: ListeningLevel;
	item_type: ListeningItemType;
	mode: ListeningAttemptMode;
	total_items: number;
	correct_count: number;
	score_percent: number;
	started_at: string;
	submitted_at: string | null;
	items?: StudentListeningAttemptItem[];
	review_items?: ListeningAttemptReviewItem[];
}

export interface AdminListeningSetSummary {
	id: string;
	title: string;
	description: string;
	level: ListeningLevel;
	level_id: string;
	item_type: ListeningItemType;
	order_index: number;
	item_count: number;
	is_published: boolean;
	version: number;
	created_at: string;
	updated_at: string;
}

export interface AdminListeningItem {
	id: string;
	item_type: ListeningItemType;
	order_index: number;
	prompt_text: string;
	question_position: ListeningQuestionPosition;
	script: ListeningScriptTurn[];
	script_hash: string;
	audio_media_id?: string | null;
	audio_url?: string;
	situation_image_media_id?: string | null;
	situation_image_url?: string;
	options: ListeningAdminOption[];
	correct_index: number;
	explanation_html: string;
	created_at: string;
	updated_at: string;
}

export interface AdminListeningSetDetail extends AdminListeningSetSummary {
	items: AdminListeningItem[];
}

export interface ListeningRenderAudioData {
	set: AdminListeningSetDetail;
	rendered_count: number;
	skipped_count: number;
}

export interface ListeningListQuery extends PaginationQueryOptions {
	level?: string;
	type?: string;
}

export interface AdminListeningListQuery extends PaginationQueryOptions {
	level?: string;
	type?: string;
	status?: string;
}

export interface StartListeningAttemptPayload {
	mode: ListeningAttemptMode;
}

export interface AnswerListeningItemPayload {
	item_id: string;
	selected_index: number;
}

export interface SubmitListeningAttemptPayload {
	answers: AnswerListeningItemPayload[];
}

export interface ListeningOptionInput {
	index: number;
	label?: string;
	image_media_id?: string;
	script_text?: string;
	voice?: string;
}

export interface ListeningItemInput {
	id?: string;
	item_type?: ListeningItemType;
	order_index?: number;
	prompt_text: string;
	question_position: ListeningQuestionPosition;
	script: ListeningScriptTurn[];
	situation_image_media_id?: string;
	options: ListeningOptionInput[];
	correct_index: number;
	explanation_html: string;
}

export interface ListeningSetPayload {
	title: string;
	description: string;
	level: ListeningLevel;
	level_id?: string;
	item_type: ListeningItemType;
	order_index: number;
	is_published: boolean;
	version?: number;
	items: ListeningItemInput[];
}

export class ListeningApiError extends HttpError {
	constructor(
		status: number,
		message: string,
		public readonly fieldErrors: Record<string, string> = {}
	) {
		super(status, message);
		this.name = 'ListeningApiError';
	}
}
