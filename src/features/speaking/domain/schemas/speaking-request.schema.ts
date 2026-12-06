import { z } from 'zod';
import { SPEAKING_LEVELS, SPEAKING_SOURCE_TYPES } from '../entities/speaking.entity';

const scoreField = (label: string) =>
	z
		.number({ message: `${label} harus berupa angka.` })
		.finite(`${label} harus berupa angka valid.`)
		.min(0, `${label} minimal 0.`)
		.max(100, `${label} maksimal 100.`);

export const recordSpeakingResultRequestSchema = z
	.object({
		source_type: z.enum(SPEAKING_SOURCE_TYPES, {
			message: 'source_type harus salah satu dari kotoba, grammar, reading, atau listening.'
		}),
		item_key: z
			.string()
			.trim()
			.min(1, 'item_key wajib diisi.')
			.max(200, 'item_key maksimal 200 karakter.')
			.refine((val) => !/[\s\p{C}]/u.test(val), 'item_key tidak boleh mengandung spasi atau karakter kontrol.'),
		level: z
			.string()
			.trim()
			.transform((val) => val.toUpperCase())
			.refine(
				(val) => val === '' || (SPEAKING_LEVELS as readonly string[]).includes(val),
				'Level harus salah satu dari N5, N4, N3, N2, atau N1.'
			)
			.optional(),
		reference_text: z
			.string()
			.trim()
			.min(1, 'reference_text wajib diisi.')
			.max(1000, 'reference_text maksimal 1000 karakter.'),
		duration_ms: z
			.number()
			.int('duration_ms harus bilangan bulat.')
			.min(1, 'duration_ms minimal 1 ms.')
			.max(120_000, 'duration_ms melebihi batas maksimal.'),
		overall_score: scoreField('overall_score'),
		accuracy_score: scoreField('accuracy_score'),
		fluency_score: scoreField('fluency_score'),
		completeness_score: scoreField('completeness_score')
	})
	.strict();
