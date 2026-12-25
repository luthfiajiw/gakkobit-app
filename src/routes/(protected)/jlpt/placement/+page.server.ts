import { redirect } from '@sveltejs/kit';
import {
	getJlptPlacementAttemptDetailUseCase,
	getJlptPlacementStatusUseCase
} from '$dependencies/jlpt.dependency';
import { JlptApiError } from '$features/jlpt/domain/entities/jlpt.entity';
import type {
	PlacementAttemptDetail,
	PlacementStatusData
} from '$features/jlpt/domain/entities/jlpt-placement.entity';
import type { PageServerLoad } from './$types';

export const load: PageServerLoad = async () => {
	try {
		const status: PlacementStatusData = await getJlptPlacementStatusUseCase.exec();
		let attempt: PlacementAttemptDetail | null = null;
		if (status.in_progress_attempt_id) {
			attempt = await getJlptPlacementAttemptDetailUseCase
				.exec(status.in_progress_attempt_id)
				.catch(() => null);
		}
		return {
			status,
			attempt,
			loadError: null
		};
	} catch (cause) {
		if (cause instanceof JlptApiError && cause.status === 401) {
			redirect(303, '/signin');
		}
		return {
			status: null,
			attempt: null,
			loadError: cause instanceof Error ? cause.message : 'Gagal memuat status Placement Test.'
		};
	}
};
