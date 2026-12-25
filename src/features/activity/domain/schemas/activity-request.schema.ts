import { z } from 'zod';
import { resourceIdSchema } from '$lib/validation/schema-primitives';

const practiceCompleteKindValues = [
	'kanji_practice',
	'grammar_practice',
	'reading_complete',
	'speaking_practice'
] as const;

export const practiceCompleteRequestSchema = z.strictObject({
	kind: z.preprocess(
		(value) => (typeof value === 'string' ? value.trim() : value),
		z.enum(practiceCompleteKindValues, {
			error:
				'kind harus salah satu dari kanji_practice, grammar_practice, reading_complete, atau speaking_practice'
		})
	),
	item_id: resourceIdSchema
});
