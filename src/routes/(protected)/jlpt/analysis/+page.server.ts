import { redirect } from '@sveltejs/kit';
import {
	getJlptWeaknessAnalysisUseCase
} from '$dependencies/jlpt.dependency';
import { isJlptLevel, JlptApiError } from '$features/jlpt/domain/entities/jlpt.entity';
import type { PageServerLoad } from './$types';

export const load: PageServerLoad = async (event) => {
	const rawLevel = event.url.searchParams.get('level')?.trim().toUpperCase() ?? null;
	const selectedLevel = isJlptLevel(rawLevel) ? rawLevel : 'all';

	try {
		const analysis = await getJlptWeaknessAnalysisUseCase.exec(
			selectedLevel === 'all' ? undefined : selectedLevel
		);
		return {
			analysis,
			selectedLevel,
			loadError: null
		};
	} catch (cause) {
		if (cause instanceof JlptApiError && cause.status === 401) {
			redirect(303, '/signin');
		}
		return {
			analysis: null,
			selectedLevel,
			loadError:
				cause instanceof Error
					? cause.message
					: 'Gagal memuat Analisis Kelemahan JLPT. Silakan coba lagi.'
		};
	}
};
