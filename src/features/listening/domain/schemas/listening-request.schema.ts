import { z } from 'zod';
import {
	LISTENING_ATTEMPT_MODES,
	LISTENING_ITEM_TYPES,
	LISTENING_LEVELS,
	LISTENING_MAX_PAUSE_MS,
	LISTENING_QUESTION_POSITIONS
} from '../entities/listening.entity';

const uuidStringSchema = z.string().trim().uuid('UUID tidak valid.');

const furiganaSchema = z
	.object({
		text: z.string(),
		reading: z.string().optional()
	})
	.strict();

const scriptTurnSchema = z
	.object({
		speaker: z.string().trim().max(120, 'Nama pembicara maksimal 120 karakter.'),
		voice: z.string().trim().min(1, 'Suara Azure TTS wajib dipilih.'),
		text: z.string().trim().min(1, 'Teks giliran bicara wajib diisi.'),
		furigana: z.array(furiganaSchema).default([]),
		pause_ms: z
			.number()
			.int('pause_ms harus bilangan bulat.')
			.min(0, 'pause_ms minimal 0.')
			.max(LISTENING_MAX_PAUSE_MS, `pause_ms maksimal ${LISTENING_MAX_PAUSE_MS}.`)
	})
	.strict();

const optionInputSchema = z
	.object({
		index: z.number().int().min(0, 'Indeks opsi tidak valid.'),
		label: z.string().trim().optional(),
		image_media_id: uuidStringSchema.optional(),
		script_text: z.string().trim().optional(),
		voice: z.string().trim().optional()
	})
	.strict();

const itemInputSchema = z
	.object({
		id: uuidStringSchema.optional(),
		item_type: z.enum(LISTENING_ITEM_TYPES).optional(),
		order_index: z.number().int().min(1).optional(),
		prompt_text: z.string().trim().min(1, 'Pertanyaan soal wajib diisi.'),
		question_position: z.enum(LISTENING_QUESTION_POSITIONS).default('after'),
		script: z
			.array(scriptTurnSchema)
			.min(1, 'Naskah audio (script) wajib memiliki minimal 1 giliran bicara.'),
		situation_image_media_id: uuidStringSchema.optional(),
		options: z
			.array(optionInputSchema)
			.min(2, 'Setiap soal harus memiliki minimal 2 pilihan jawaban.')
			.max(6, 'Setiap soal maksimal memiliki 6 pilihan jawaban.'),
		correct_index: z.number().int().min(0, 'Indeks jawaban benar tidak valid.'),
		explanation_html: z.string()
	})
	.strict();

const baseSetSchema = z
	.object({
		title: z
			.string()
			.trim()
			.min(1, 'Judul set choukai wajib diisi.')
			.max(160, 'Judul set choukai maksimal 160 karakter.'),
		description: z.string().trim().max(500, 'Deskripsi maksimal 500 karakter.'),
		level: z.enum(LISTENING_LEVELS, {
			message: 'Level JLPT harus salah satu dari N5, N4, N3, N2, atau N1.'
		}),
		level_id: uuidStringSchema.optional(),
		item_type: z.enum(LISTENING_ITEM_TYPES, {
			message: 'Tipe choukai harus salah satu dari kadai, point, gaiyou, hatsuwa, sokuji, atau tougou.'
		}),
		order_index: z
			.number()
			.int('Urutan harus bilangan bulat.')
			.min(1, 'Urutan minimal 1.')
			.max(2147483647, 'Urutan melebihi batas.'),
		is_published: z.boolean(),
		items: z.array(itemInputSchema)
	})
	.strict();

export const createListeningSetAdminRequestSchema = baseSetSchema.extend({
	version: z.number().int().min(0).optional()
});

export const updateListeningSetAdminRequestSchema = baseSetSchema.extend({
	version: z.number().int('Versi harus bilangan bulat.').min(1, 'Versi set wajib dikirim.')
});

export const startListeningAttemptRequestSchema = z
	.object({
		mode: z.enum(LISTENING_ATTEMPT_MODES, {
			message: 'Mode percobaan harus practice atau simulation.'
		})
	})
	.strict();

export const answerListeningItemRequestSchema = z
	.object({
		item_id: uuidStringSchema,
		selected_index: z.number().int('Indeks pilihan tidak valid.').min(0, 'Indeks pilihan minimal 0.')
	})
	.strict();

export const submitListeningAttemptRequestSchema = z
	.object({
		answers: z.array(answerListeningItemRequestSchema)
	})
	.strict();
