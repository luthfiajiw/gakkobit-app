import { error, redirect } from '@sveltejs/kit';
import {
	getJlptPlacementAttemptDetailUseCase
} from '$dependencies/jlpt.dependency';
import { JlptApiError } from '$features/jlpt/domain/entities/jlpt.entity';
import type { PageServerLoad } from './$types';

export const load: PageServerLoad = async ({ params }) => {
	try {
		const attempt = await getJlptPlacementAttemptDetailUseCase.exec(params.attemptId);
		return { attempt };
	} catch (cause) {
		if (cause instanceof JlptApiError) {
			if (cause.status === 401) redirect(303, '/signin');
			if (cause.status === 404) error(404, cause.message);
			error(cause.status, cause.message);
		}
		error(500, 'Gagal memuat hasil Placement Test.');
	}
};
