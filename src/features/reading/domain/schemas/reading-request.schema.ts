import { z } from 'zod';
import { resourceIdSchema } from '$lib/validation/schema-primitives';
import { READING_LEVELS } from '../entities/reading.entity';

const tokenOverrideSchema = z
	.strictObject({
		paragraph: z.number().int().min(0, 'Indeks paragraph, sentence, dan token tidak boleh negatif.'),
		sentence: z.number().int().min(0, 'Indeks paragraph, sentence, dan token tidak boleh negatif.'),
		token: z.number().int().min(0, 'Indeks paragraph, sentence, dan token tidak boleh negatif.'),
		reading: z.string().trim().optional(),
		gloss_id: z.string().trim().optional()
	})
	.superRefine((value, ctx) => {
		if (value.reading === undefined && value.gloss_id === undefined) {
			ctx.addIssue({
				code: 'custom',
				path: ['reading'],
				message: 'Override harus menyertakan reading atau gloss_id.'
			});
		}
	});

const questionOptionSchema = z.strictObject({
	label: z.string().trim().min(1, 'Teks pilihan jawaban tidak boleh kosong.')
});

const questionInputSchema = z
	.strictObject({
		prompt_text: z.string().trim().min(1, 'Pertanyaan wajib diisi.'),
		options: z
			.array(questionOptionSchema)
			.min(2, 'Setiap soal harus memiliki antara 2 sampai 6 pilihan jawaban.')
			.max(6, 'Setiap soal harus memiliki antara 2 sampai 6 pilihan jawaban.'),
		correct_index: z.number().int().min(0),
		explanation: z.string().trim().default(''),
		order_index: z.number().int().min(0).max(2147483647).optional()
	})
	.superRefine((value, ctx) => {
		if (value.correct_index < 0 || value.correct_index >= value.options.length) {
			ctx.addIssue({
				code: 'custom',
				path: ['correct_index'],
				message: 'correct_index di luar jumlah pilihan jawaban.'
			});
		}
	});

export const previewReadingAdminRequestSchema = z.strictObject({
	body_raw: z
		.string()
		.trim()
		.min(1, 'Teks bacaan wajib diisi.')
		.refine((value) => [...value].length <= 20000, 'Teks bacaan maksimal 20.000 karakter.'),
	token_overrides: z.array(tokenOverrideSchema).optional()
});

const readingBaseSchema = z.strictObject({
	title: z
		.string()
		.trim()
		.min(1, 'Judul bacaan wajib diisi, maksimal 160 karakter.')
		.refine(
			(value) => [...value].length <= 160,
			'Judul bacaan wajib diisi, maksimal 160 karakter.'
		),
	level: z.preprocess(
		(value) => (typeof value === 'string' ? value.trim().toUpperCase() : value),
		z.union([
			z.literal(''),
			z.enum(READING_LEVELS, {
				error: 'Level harus salah satu dari N5, N4, N3, N2, atau N1.'
			})
		])
	),
	level_id: resourceIdSchema.nullable().optional(),
	order_index: z
		.number()
		.int('Urutan harus antara 1 dan 2147483647.')
		.min(1, 'Urutan harus antara 1 dan 2147483647.')
		.max(2147483647, 'Urutan harus antara 1 dan 2147483647.'),
	body_raw: z
		.string()
		.trim()
		.min(1, 'Teks bacaan wajib diisi.')
		.refine((value) => [...value].length <= 20000, 'Teks bacaan maksimal 20.000 karakter.'),
	translations: z
		.array(z.string().trim())
		.default([]),
	token_overrides: z.array(tokenOverrideSchema).nullable().optional(),
	questions: z.array(questionInputSchema).default([]),
	is_published: z.boolean(),
	version: z.number().int().min(1).optional()
});

function buildReadingSchema(isUpdate: boolean) {
	return readingBaseSchema
		.superRefine((value, ctx) => {
			if (!value.level && !value.level_id) {
				ctx.addIssue({
					code: 'custom',
					path: ['level'],
					message: 'Level JLPT wajib dipilih (N5–N1).'
				});
			}
			if (isUpdate && (!value.version || value.version < 1)) {
				ctx.addIssue({
					code: 'custom',
					path: ['version'],
					message: 'Versi bacaan wajib dikirim.'
				});
			}
		})
		.transform((value) => {
			const normalized: Record<string, unknown> = {
				title: value.title,
				level: value.level,
				order_index: value.order_index,
				body_raw: value.body_raw,
				translations: value.translations,
				questions: value.questions.map((q, index) => ({
					...q,
					order_index: index + 1
				})),
				is_published: value.is_published
			};
			if (value.level_id) normalized.level_id = value.level_id;
			if (value.token_overrides !== undefined && value.token_overrides !== null) {
				normalized.token_overrides = value.token_overrides;
			}
			if (value.version !== undefined) normalized.version = value.version;
			return normalized;
		});
}

export const createReadingAdminRequestSchema = buildReadingSchema(false);
export const updateReadingAdminRequestSchema = buildReadingSchema(true);
