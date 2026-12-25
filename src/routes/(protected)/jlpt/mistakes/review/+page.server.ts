import { error, redirect } from '@sveltejs/kit';
import {
	getJlptMistakeReviewSessionUseCase
} from '$dependencies/jlpt.dependency';
import {
	isJlptLevel,
	isJlptMondaiType,
	isJlptSection,
	JlptApiError
} from '$features/jlpt/domain/entities/jlpt.entity';
import {
	MISTAKE_SOURCE_TYPES,
	type MistakeSourceType
} from '$features/jlpt/domain/entities/jlpt-mistake.entity';
import type { PageServerLoad } from './$types';

export const load: PageServerLoad = async (event) => {
	const rawSource = event.url.searchParams.get('source_type') ?? '';
	const sourceType: MistakeSourceType | undefined = (
		MISTAKE_SOURCE_TYPES as readonly string[]
	).includes(rawSource)
		? (rawSource as MistakeSourceType)
		: undefined;

	const rawLevel = event.url.searchParams.get('level')?.trim().toUpperCase() ?? '';
	const level = isJlptLevel(rawLevel) ? rawLevel : undefined;

	const rawSection = event.url.searchParams.get('section') ?? '';
	const section = isJlptSection(rawSection) ? rawSection : undefined;

	const rawMondai = event.url.searchParams.get('mondai_type') ?? '';
	const mondaiType = isJlptMondaiType(rawMondai) ? rawMondai : undefined;

	const rawLimit = Number(event.url.searchParams.get('limit') ?? '10');
	const limit = Number.isFinite(rawLimit) && rawLimit > 0 ? Math.min(30, rawLimit) : 10;

	try {
		const session = await getJlptMistakeReviewSessionUseCase.exec({
			source_type: sourceType,
			level,
			section,
			mondai_type: mondaiType,
			limit
		});
		return { session };
	} catch (cause) {
		if (cause instanceof JlptApiError) {
			if (cause.status === 401) redirect(303, '/signin');
			error(cause.status, cause.message);
		}
		error(500, 'Gagal memuat sesi review Bank Soal Salah.');
	}
};
