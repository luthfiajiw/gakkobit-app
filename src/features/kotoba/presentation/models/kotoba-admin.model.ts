import type { KotobaMediaKind } from '$features/kotoba/domain/entities/kotoba-api.entity';
import type { KotobaTopic } from '$features/kotoba/domain/entities/kotoba.entity';
import {
	defaultKotobaType,
	type KotobaVocabulary
} from '$features/kotoba/domain/entities/kotoba.entity';

export interface KotobaAdminMedia {
	mediaId?: string;
	expiresAt?: string;
	url: string;
	file: File | null;
}

export interface KotobaAdminVocabulary extends KotobaVocabulary {
	serverId?: string;
}

export interface KotobaAdminTopic extends Omit<KotobaTopic, 'vocabularyCount'> {
	version?: number;
	vocabularyCount?: number;
	order: number;
	active: boolean;
	visible: boolean;
	cover: KotobaAdminMedia | null;
	vocabulary: KotobaAdminVocabulary[];
}

export type KotobaAdminErrors = Record<string, string>;
export const KOTOBA_MAX_COVER_BYTES = 2 * 1024 * 1024;

export function emptyKotobaAdminVocabulary(id: string): KotobaAdminVocabulary {
	return {
		id,
		kanji: '',
		hiragana: '',
		furigana: [],
		romaji: '',
		translation: '',
		example: { japanese: '', indonesian: '' },
		type: defaultKotobaType
	};
}

export function emptyKotobaAdminTopic(order: number): KotobaAdminTopic {
	return {
		id: 'new',
		title: '',
		level: 'N5',
		category: 'Dasar',
		description: '',
		exerciseCount: 0,
		createdAt: 0,
		order,
		active: false,
		visible: true,
		cover: null,
		vocabulary: [emptyKotobaAdminVocabulary('new-word')]
	};
}

// Copy nested values explicitly: reactive proxies cannot be passed to structuredClone.
// Files are immutable and stay in this browser's layout context, never in server state.
export function cloneKotobaAdminVocabulary(word: KotobaAdminVocabulary): KotobaAdminVocabulary {
	return {
		...word,
		example: { ...word.example },
		furigana: word.furigana.map((part) => ({ ...part }))
	};
}

export function cloneKotobaAdminTopic(topic: KotobaAdminTopic): KotobaAdminTopic {
	return {
		...topic,
		cover: topic.cover ? { ...topic.cover } : null,
		vocabulary: topic.vocabulary.map(cloneKotobaAdminVocabulary)
	};
}

export function kotobaAdminWholeWordFurigana(word: Pick<KotobaVocabulary, 'kanji' | 'hiragana'>) {
	return [{ text: word.kanji, reading: word.hiragana === word.kanji ? undefined : word.hiragana }];
}

export function validateKotobaAdminTopic(topic: KotobaAdminTopic): KotobaAdminErrors {
	const errors: KotobaAdminErrors = {};
	if (!topic.title.trim()) errors.title = 'Nama topik wajib diisi.';
	if (!topic.description.trim()) errors.description = 'Deskripsi topik wajib diisi.';
	if (topic.description.length > 200) errors.description = 'Deskripsi maksimal 200 karakter.';
	if (!Number.isInteger(topic.order) || topic.order < 1) errors.order = 'Urutan minimal 1.';
	if (!topic.cover) errors.cover = 'Pilih gambar cover untuk topik ini.';
	if (!topic.vocabulary.length) errors.vocabulary = 'Tambahkan minimal satu kosakata.';
	for (const word of topic.vocabulary) {
		const required = {
			kanji: ['Kata Jepang', word.kanji],
			hiragana: ['Hiragana / kana', word.hiragana],
			romaji: ['Romaji', word.romaji],
			translation: ['Arti Indonesia', word.translation],
			japanese: ['Contoh kalimat Jepang', word.example.japanese],
			indonesian: ['Terjemahan Indonesia', word.example.indonesian]
		};
		for (const [field, [label, value]] of Object.entries(required)) {
			if (!value.trim()) errors[`${word.id}.${field}`] = `${label} wajib diisi.`;
		}
		if (
			word.furigana.length &&
			(word.furigana.some((part) => !part.text.trim()) ||
				word.furigana.map((part) => part.text).join('') !== word.kanji)
		) {
			errors[`${word.id}.furigana`] = 'Gabungan teks segmen harus sama dengan kata Jepang.';
		}
	}
	return errors;
}

export function validateKotobaAdminMedia(file: File, kind: KotobaMediaKind = 'cover'): string {
	if (kind !== 'cover') return 'Jenis media tidak didukung.';
	if (!file.size) return 'File kosong. Pilih file lain.';
	if (file.size > KOTOBA_MAX_COVER_BYTES) {
		return 'Ukuran gambar maksimal 2 MiB.';
	}
	const allowedTypes = ['image/png', 'image/jpeg'];
	const extension = /\.(png|jpe?g)$/i;
	if (!extension.test(file.name) || (file.type && !allowedTypes.includes(file.type))) {
		return 'Gunakan gambar PNG atau JPG.';
	}
	return '';
}
