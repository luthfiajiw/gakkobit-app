export const kotobaLevels = ['N5', 'N4', 'N3', 'N2', 'N1'] as const;
export type KotobaLevel = (typeof kotobaLevels)[number];

export const kotobaCategories = ['Dasar', 'Populer', 'Pemula'] as const;
export type KotobaCategory = (typeof kotobaCategories)[number];

export interface KotobaTopic {
	id: string;
	level: KotobaLevel;
	title: string;
	description: string;
	category: KotobaCategory;
	vocabularyCount: number;
	exerciseCount: number;
	createdAt: number;
	coverUrl?: string;
	mediaExpiresAt?: string;
}

// Values mirror the backend `kotoba_vocabulary_type` enum; labels are shown in the UI.
export const kotobaTypes = [
	'verb',
	'adjective',
	'adverb',
	'question_word',
	'noun',
	'family_member',
	'counter',
	'day_date_month',
	'other'
] as const;
export type KotobaType = (typeof kotobaTypes)[number];
export const defaultKotobaType: KotobaType = 'other';

export const kotobaTypeLabels: Record<KotobaType, string> = {
	verb: 'Kata Kerja',
	adjective: 'Kata Sifat',
	adverb: 'Kata Keterangan',
	question_word: 'Kata Tanya',
	noun: 'Kata Benda',
	family_member: 'Anggota Keluarga',
	counter: 'Cara Menghitung',
	day_date_month: 'Hari, Tanggal & Bulan',
	other: 'Lainnya'
};

export interface KotobaVocabulary {
	id: string;
	kanji: string;
	hiragana: string;
	// Only kanji segments have a reading; kana segments render as plain text.
	furigana: {
		text: string;
		reading?: string;
	}[];
	romaji: string;
	translation: string;
	example: {
		japanese: string;
		indonesian: string;
	};
	type: KotobaType;
}

export interface KotobaTopicDetail {
	id?: string;
	coverUrl?: string;
	mediaExpiresAt?: string;
	title: string;
	level: KotobaLevel;
	description: string;
	vocabulary: KotobaVocabulary[];
}
