import { z } from 'zod';
import { resourceIdSchema } from '$lib/validation/schema-primitives';

const srsItemTypeValues = ['vocabulary', 'kanji', 'grammar'] as const;
const srsSourceTypeValues = ['kotoba_topic', 'kanji_set', 'grammar_topic'] as const;

export const srsEnrollRequestSchema = z.strictObject({
	source_type: z.preprocess(
		(value) => (typeof value === 'string' ? value.trim() : value),
		z.enum(srsSourceTypeValues, {
			error: 'source_type harus salah satu dari kotoba_topic, kanji_set, atau grammar_topic'
		})
	),
	source_id: resourceIdSchema
});

export const submitSrsReviewRequestSchema = z
	.strictObject({
		item_type: z
			.preprocess(
				(value) => (typeof value === 'string' ? value.trim() : value),
				z.union([
					z.literal(''),
					z.enum(srsItemTypeValues, {
						error: 'item_type harus salah satu dari vocabulary, kanji, atau grammar'
					})
				])
			)
			.optional(),
		item_id: resourceIdSchema.optional(),
		vocabulary_id: resourceIdSchema.optional(),
		rating: z
			.number()
			.int('rating harus antara 1 sampai 4')
			.min(1, 'rating harus antara 1 sampai 4')
			.max(4, 'rating harus antara 1 sampai 4'),
		duration_ms: z
			.number()
			.int('duration_ms harus antara 0 sampai 600000')
			.min(0, 'duration_ms harus antara 0 sampai 600000')
			.max(600000, 'duration_ms harus antara 0 sampai 600000'),
		idempotency_key: z
			.string()
			.trim()
			.min(1, 'idempotency_key wajib diisi dan maksimal 128 karakter')
			.refine(
				(value) => [...value].length <= 128,
				'idempotency_key wajib diisi dan maksimal 128 karakter'
			)
	})
	.superRefine((value, ctx) => {
		const effectiveItemType = value.item_type || 'vocabulary';

		if (!value.item_id && !value.vocabulary_id) {
			ctx.addIssue({
				code: 'custom',
				path: ['item_id'],
				message: 'item_id atau vocabulary_id wajib diisi'
			});
			return;
		}

		if (value.vocabulary_id && effectiveItemType !== 'vocabulary') {
			ctx.addIssue({
				code: 'custom',
				path: ['vocabulary_id'],
				message: 'vocabulary_id hanya dapat digunakan untuk item_type vocabulary'
			});
		}

		if (
			value.item_id &&
			value.vocabulary_id &&
			value.item_id.toLowerCase() !== value.vocabulary_id.toLowerCase()
		) {
			ctx.addIssue({
				code: 'custom',
				path: ['vocabulary_id'],
				message: 'item_id dan vocabulary_id tidak boleh berbeda'
			});
		}
	})
	.transform((value) => {
		const effectiveItemType = (value.item_type || 'vocabulary') as (typeof srsItemTypeValues)[number];
		const effectiveItemId = value.item_id ?? value.vocabulary_id!;
		const normalized: {
			item_type: (typeof srsItemTypeValues)[number];
			item_id: string;
			vocabulary_id?: string;
			rating: number;
			duration_ms: number;
			idempotency_key: string;
		} = {
			item_type: effectiveItemType,
			item_id: effectiveItemId,
			rating: value.rating,
			duration_ms: value.duration_ms,
			idempotency_key: value.idempotency_key
		};
		if (effectiveItemType === 'vocabulary') {
			normalized.vocabulary_id = effectiveItemId;
		}
		return normalized;
	});
