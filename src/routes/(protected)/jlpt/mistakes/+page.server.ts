import { redirect } from '@sveltejs/kit';
import {
	listJlptMistakesUseCase
} from '$dependencies/jlpt.dependency';
import {
	isJlptLevel,
	isJlptMondaiType,
	isJlptSection,
	JlptApiError
} from '$features/jlpt/domain/entities/jlpt.entity';
import {
	MISTAKE_SOURCE_TYPES,
	MISTAKE_STATUSES,
	type MistakeSourceType,
	type MistakeStatus
} from '$features/jlpt/domain/entities/jlpt-mistake.entity';
import { defaultPaginationMeta, parsePaginationParams } from '$lib/models/pagination.model';
import type { PageServerLoad } from './$types';

export const load: PageServerLoad = async (event) => {
	event.depends('jlpt:mistakes');
	const rawStatus = event.url.searchParams.get('status') ?? 'active';
	const status: MistakeStatus = (MISTAKE_STATUSES as readonly string[]).includes(rawStatus)
		? (rawStatus as MistakeStatus)
		: 'active';

	const rawSource = event.url.searchParams.get('source_type') ?? '';
	const sourceType: MistakeSourceType | '' = (MISTAKE_SOURCE_TYPES as readonly string[]).includes(
		rawSource
	)
		? (rawSource as MistakeSourceType)
		: '';

	const rawLevel = event.url.searchParams.get('level')?.trim().toUpperCase() ?? '';
	const level = isJlptLevel(rawLevel) ? rawLevel : '';

	const rawSection = event.url.searchParams.get('section') ?? '';
	const section = isJlptSection(rawSection) ? rawSection : '';

	const rawMondai = event.url.searchParams.get('mondai_type') ?? '';
	const mondaiType = isJlptMondaiType(rawMondai) ? rawMondai : '';

	const pagination = parsePaginationParams(event.url);
	const limit = event.url.searchParams.has('limit') ? pagination.limit : 20;

	try {
		const res = await listJlptMistakesUseCase.exec({
			status,
			source_type: sourceType || undefined,
			level: level || undefined,
			section: section || undefined,
			mondai_type: mondaiType || undefined,
			page: pagination.page,
			limit
		});
		return {
			counts: res.counts,
			items: res.items,
			meta: res.meta,
			filters: {
				status,
				source_type: sourceType,
				level,
				section,
				mondai_type: mondaiType
			},
			loadError: null
		};
	} catch (cause) {
		if (cause instanceof JlptApiError && cause.status === 401) {
			redirect(303, '/signin');
		}
		return {
			counts: { active: 0, mastered: 0, archived: 0 },
			items: [],
			meta: defaultPaginationMeta(0, limit ?? 20, pagination.page ?? 1),
			filters: {
				status,
				source_type: sourceType,
				level,
				section,
				mondai_type: mondaiType
			},
			loadError:
				cause instanceof Error ? cause.message : 'Gagal memuat Bank Soal Salah. Silakan coba lagi.'
		};
	}
};
