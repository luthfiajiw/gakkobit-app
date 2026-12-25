import { z } from 'zod';
import { resourceIdSchema } from '$lib/validation/schema-primitives';
import { KANJI_LEVELS } from '../entities/kanji.entity';

const cleanList = z.array(z.string()).transform((items) => {
	const seen = new Set<string>();
	const out: string[] = [];
	for (const raw of items) {
		const trimmed = raw.trim();
		if (!trimmed || seen.has(trimmed)) continue;
		seen.add(trimmed);
		out.push(trimmed);
	}
	return out;
});

const furiganaSegmentSchema = z.strictObject({
	text: z.string().trim().min(1, 'Teks segmen furigana tidak boleh kosong.'),
	reading: z.string().trim().optional()
});

const manualExampleInputSchema = z
	.strictObject({
		word: z.string().trim().min(1, 'Kata contoh wajib diisi.'),
		reading: z.string().trim().min(1, 'Bacaan contoh wajib diisi.'),
		furigana: z.array(furiganaSegmentSchema).default([]),
		meaning_id: z.string().trim().min(1, 'Arti contoh wajib diisi.'),
		order_index: z.number().int().min(0).max(2147483647).optional()
	})
	.transform((example) => {
		if (example.furigana.length > 0) return example;
		return {
			...example,
			furigana: [
				{
					text: example.word,
					...(example.word === example.reading ? {} : { reading: example.reading })
				}
			]
		};
	});

export const updateKanjiAdminRequestSchema = z
	.strictObject({
		level: z.preprocess(
			(value) => (typeof value === 'string' ? value.trim().toUpperCase() : value),
			z.union([
				z.literal(''),
				z.enum(KANJI_LEVELS, {
					error: 'Level harus salah satu dari N5, N4, N3, N2, atau N1.'
				})
			])
		),
		level_id: resourceIdSchema.nullable().optional(),
		order_index: z
			.number()
			.int('Urutan harus antara 0 dan 2147483647.')
			.min(0, 'Urutan harus antara 0 dan 2147483647.')
			.max(2147483647, 'Urutan harus antara 0 dan 2147483647.'),
		meanings_id: cleanList,
		onyomi: cleanList,
		kunyomi: cleanList,
		radical_id: z
			.number()
			.int('radical_id harus antara 1 sampai 214.')
			.min(1, 'radical_id harus antara 1 sampai 214.')
			.max(2147483647)
			.refine((value) => value <= 214, 'radical_id harus antara 1 sampai 214.')
			.nullable()
			.optional(),
		frequency: z
			.number()
			.int('frequency harus lebih dari 0.')
			.min(1, 'frequency harus lebih dari 0.')
			.nullable()
			.optional(),
		is_published: z.boolean(),
		version: z.number().int('Versi kanji wajib dikirim.').min(1, 'Versi kanji wajib dikirim.'),
		manual_examples: z.array(manualExampleInputSchema).default([])
	})
	.superRefine((value, ctx) => {
		if (value.is_published) {
			if (value.meanings_id.length === 0) {
				ctx.addIssue({
					code: 'custom',
					path: ['meanings_id'],
					message: 'Arti bahasa Indonesia wajib diisi sebelum mempublikasikan kanji.'
				});
			}
			if (!value.level && !value.level_id) {
				ctx.addIssue({
					code: 'custom',
					path: ['level'],
					message: 'Level JLPT wajib diisi sebelum mempublikasikan kanji.'
				});
			}
		}
	})
	.transform((value) => {
		const normalized: Record<string, unknown> = {
			level: value.level,
			order_index: value.order_index,
			meanings_id: value.meanings_id,
			onyomi: value.onyomi,
			kunyomi: value.kunyomi,
			is_published: value.is_published,
			version: value.version,
			manual_examples: value.manual_examples.map((ex, index) => ({
				...ex,
				order_index: index + 1
			}))
		};
		if (value.level_id) normalized.level_id = value.level_id;
		if (value.radical_id != null) normalized.radical_id = value.radical_id;
		if (value.frequency != null) normalized.frequency = value.frequency;
		return normalized;
	});

export const updateKanjiRadicalRequestSchema = z.strictObject({
	name_id: z
		.string()
		.trim()
		.refine((value) => [...value].length <= 120, 'Nama radikal maksimal 120 karakter.')
});
