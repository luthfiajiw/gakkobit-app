import { z } from 'zod';
import { resourceIdSchema } from '$lib/validation/schema-primitives';
import { GRAMMAR_LEVELS } from '../entities/grammar.entity';

function cleanTrimmedList(items: string[], dedup: boolean): string[] {
	const out: string[] = [];
	const seen = dedup ? new Set<string>() : null;
	for (const raw of items) {
		const trimmed = raw.trim();
		if (!trimmed) continue;
		if (seen) {
			if (seen.has(trimmed)) continue;
			seen.add(trimmed);
		}
		out.push(trimmed);
	}
	return out;
}

const furiganaSegmentSchema = z.strictObject({
	text: z.string().trim().min(1, 'Teks segmen furigana tidak boleh kosong.'),
	reading: z.string().trim().optional()
});

const topicBaseSchema = z.strictObject({
	title: z
		.string()
		.trim()
		.min(1, 'Judul topik wajib diisi, maksimal 160 karakter.')
		.refine((value) => [...value].length <= 160, 'Judul topik wajib diisi, maksimal 160 karakter.'),
	description: z
		.string()
		.trim()
		.refine((value) => [...value].length <= 500, 'Deskripsi topik maksimal 500 karakter.')
		.default(''),
	level: z.preprocess(
		(value) => (typeof value === 'string' ? value.trim().toUpperCase() : value),
		z.union([
			z.literal(''),
			z.enum(GRAMMAR_LEVELS, {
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
	is_published: z.boolean(),
	version: z.number().int().min(1).optional()
});

function buildTopicSchema(isUpdate: boolean) {
	return topicBaseSchema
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
					message: 'Versi topik wajib dikirim.'
				});
			}
		})
		.transform((value) => {
			const normalized: Record<string, unknown> = {
				title: value.title,
				description: value.description,
				level: value.level,
				order_index: value.order_index,
				is_published: value.is_published
			};
			if (value.level_id) normalized.level_id = value.level_id;
			if (value.version !== undefined) normalized.version = value.version;
			return normalized;
		});
}

export const createGrammarTopicRequestSchema = buildTopicSchema(false);
export const updateGrammarTopicRequestSchema = buildTopicSchema(true);

const exampleInputSchema = z
	.strictObject({
		japanese: z.string().trim().min(1, 'Kalimat Jepang wajib diisi.'),
		furigana: z.array(furiganaSegmentSchema).default([]),
		indonesian: z.string().trim().min(1, 'Terjemahan Indonesia wajib diisi.'),
		highlight_text: z.string().trim().default(''),
		highlight_start: z.number().int().nullable().optional().default(null),
		highlight_end: z.number().int().nullable().optional().default(null),
		tokens: z.array(z.string()).default([]),
		distractors: z.array(z.string()).default([]),
		order_index: z.number().int().min(0).max(2147483647).optional()
	})
	.superRefine((value, ctx) => {
		const runes = Array.from(value.japanese);
		const hasStart = value.highlight_start !== null;
		const hasEnd = value.highlight_end !== null;
		if (hasStart !== hasEnd) {
			ctx.addIssue({
				code: 'custom',
				path: ['highlight_start'],
				message: 'highlight_start dan highlight_end harus diisi bersamaan.'
			});
		} else if (hasStart && hasEnd) {
			const start = value.highlight_start!;
			const end = value.highlight_end!;
			if (start < 0 || end <= start || end > runes.length) {
				ctx.addIssue({
					code: 'custom',
					path: ['highlight_start'],
					message: 'Rentang highlight_start/highlight_end di luar panjang kalimat Jepang.'
				});
			}
		} else if (value.highlight_text && !value.japanese.includes(value.highlight_text)) {
			ctx.addIssue({
				code: 'custom',
				path: ['highlight_text'],
				message: 'highlight_text harus terdapat di dalam kalimat Jepang.'
			});
		}
	})
	.transform((value) => {
		const runes = Array.from(value.japanese);
		let highlightText = value.highlight_text;
		if (
			!highlightText &&
			value.highlight_start !== null &&
			value.highlight_end !== null &&
			value.highlight_end <= runes.length
		) {
			highlightText = runes.slice(value.highlight_start, value.highlight_end).join('');
		}
		const furigana =
			value.furigana.length > 0 ? value.furigana : [{ text: value.japanese }];
		return {
			japanese: value.japanese,
			furigana,
			indonesian: value.indonesian,
			highlight_text: highlightText,
			highlight_start: value.highlight_start,
			highlight_end: value.highlight_end,
			tokens: cleanTrimmedList(value.tokens, false),
			distractors: cleanTrimmedList(value.distractors, true),
			order_index: value.order_index
		};
	});

const pointBaseSchema = z.strictObject({
	topic_id: resourceIdSchema,
	level: z
		.preprocess(
			(value) => (typeof value === 'string' ? value.trim().toUpperCase() : value),
			z.union([
				z.literal(''),
				z.enum(GRAMMAR_LEVELS, {
					error: 'Level harus salah satu dari N5, N4, N3, N2, atau N1.'
				})
			])
		)
		.default(''),
	level_id: resourceIdSchema.nullable().optional(),
	pattern: z
		.string()
		.trim()
		.min(1, 'Pola tata bahasa wajib diisi, maksimal 160 karakter.')
		.refine(
			(value) => [...value].length <= 160,
			'Pola tata bahasa wajib diisi, maksimal 160 karakter.'
		),
	meaning_short: z
		.string()
		.trim()
		.min(1, 'Arti singkat wajib diisi, maksimal 240 karakter.')
		.refine(
			(value) => [...value].length <= 240,
			'Arti singkat wajib diisi, maksimal 240 karakter.'
		),
	formula: z.array(z.string()).default([]),
	explanation_html: z.string().default(''),
	notes_html: z.string().default(''),
	related_point_ids: z.array(resourceIdSchema).default([]),
	order_index: z
		.number()
		.int('Urutan harus antara 1 dan 2147483647.')
		.min(1, 'Urutan harus antara 1 dan 2147483647.')
		.max(2147483647, 'Urutan harus antara 1 dan 2147483647.'),
	is_published: z.boolean(),
	version: z.number().int().min(1).optional(),
	examples: z.array(exampleInputSchema).default([])
});

function buildPointSchema(isUpdate: boolean) {
	return pointBaseSchema
		.superRefine((value, ctx) => {
			if (isUpdate && (!value.version || value.version < 1)) {
				ctx.addIssue({
					code: 'custom',
					path: ['version'],
					message: 'Versi pola tata bahasa wajib dikirim.'
				});
			}
		})
		.transform((value) => {
			const seenRelated = new Set<string>();
			const relatedPointIds: string[] = [];
			for (const rid of value.related_point_ids) {
				const lower = rid.toLowerCase();
				if (seenRelated.has(lower)) continue;
				seenRelated.add(lower);
				relatedPointIds.push(rid);
			}

			const normalized: Record<string, unknown> = {
				topic_id: value.topic_id,
				level: value.level,
				pattern: value.pattern,
				meaning_short: value.meaning_short,
				formula: cleanTrimmedList(value.formula, false),
				explanation_html: value.explanation_html,
				notes_html: value.notes_html,
				related_point_ids: relatedPointIds,
				order_index: value.order_index,
				is_published: value.is_published,
				examples: value.examples.map((ex, index) => ({
					...ex,
					order_index: index + 1
				}))
			};
			if (value.level_id) normalized.level_id = value.level_id;
			if (value.version !== undefined) normalized.version = value.version;
			return normalized;
		});
}

export const createGrammarPointRequestSchema = buildPointSchema(false);
export const updateGrammarPointRequestSchema = buildPointSchema(true);
